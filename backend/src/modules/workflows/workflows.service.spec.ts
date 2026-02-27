import { Test, TestingModule } from '@nestjs/testing';
import { WorkflowsService } from './workflows.service';
import { getModelToken } from '@nestjs/mongoose';
import { WorkflowTransition } from './workflow-transition.schema';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

describe('WorkflowsService', () => {
    let service: WorkflowsService;

    const mockWorkflowModel = {
        findOne: jest.fn(),
    };
    const mockWorkflowStateModel = {
        find: jest.fn(),
    };
    const mockWorkflowTransitionModel = {
        findOne: jest.fn(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WorkflowsService,
                { provide: getModelToken('Workflow'), useValue: mockWorkflowModel },
                { provide: getModelToken('WorkflowState'), useValue: mockWorkflowStateModel },
                { provide: getModelToken('WorkflowTransition'), useValue: mockWorkflowTransitionModel },
            ],
        }).compile();

        service = module.get<WorkflowsService>(WorkflowsService);
    });

    describe('validateTransition', () => {
        it('should throw Error if fromState matches toState', async () => {
            await expect(
                service.validateTransition('tenantA', 'workflow1', 'stateA', 'stateA', 'role1')
            ).rejects.toThrowError('Cannot transition to the same state');
        });

        it('should throw NotFoundException if transition definition does not exist', async () => {
            mockWorkflowTransitionModel.findOne.mockReturnValue({
                exec: jest.fn().mockResolvedValue(null)
            });
            await expect(
                service.validateTransition('tenantA', 'workflow1', 'stateA', 'stateB', 'role1')
            ).rejects.toThrow(NotFoundException);
        });

        it('should throw ForbiddenException if user role lacks permission to transition', async () => {
            const mockTransition = {
                allowedRoles: [new Types.ObjectId()]
            };

            mockWorkflowTransitionModel.findOne.mockReturnValue({
                exec: jest.fn().mockResolvedValue(mockTransition)
            });
            await expect(
                service.validateTransition('tenantA', 'workflow1', 'stateA', 'stateB', 'role_unauthorized')
            ).rejects.toThrow(ForbiddenException);
        });

        it('should return the transition mapping if the role is authorized', async () => {
            const authorizedRoleId = new Types.ObjectId();
            const mockTransition = {
                allowedRoles: [authorizedRoleId],
                _id: new Types.ObjectId()
            };

            mockWorkflowTransitionModel.findOne.mockReturnValue({
                exec: jest.fn().mockResolvedValue(mockTransition)
            });

            const result = await service.validateTransition('tenantA', 'workflow1', 'stateA', 'stateB', authorizedRoleId.toString());
            expect(result).toBeDefined();
            expect(result._id).toEqual(mockTransition._id);
        });
    });
});
