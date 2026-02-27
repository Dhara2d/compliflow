import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WorkflowState, WorkflowStateDocument, WorkflowTransition, WorkflowTransitionDocument } from './workflow.schema';

@Injectable()
export class WorkflowsService {
    constructor(
        @InjectModel(WorkflowState.name) private stateModel: Model<WorkflowStateDocument>,
        @InjectModel(WorkflowTransition.name) private transitionModel: Model<WorkflowTransitionDocument>,
    ) { }

    // --- States ---
    async createState(createStateDto: any, tenantId: string): Promise<WorkflowState> {
        const existingState = await this.stateModel.findOne({
            name: createStateDto.name,
            tenantId: new Types.ObjectId(tenantId)
        });

        if (existingState) {
            throw new BadRequestException(`A Workflow State named '${createStateDto.name}' already exists.`);
        }

        const createdState = new this.stateModel({
            ...createStateDto,
            tenantId: new Types.ObjectId(tenantId),
        });
        return createdState.save();
    }

    async findAllStates(tenantId: string): Promise<WorkflowState[]> {
        return this.stateModel.find({ tenantId: new Types.ObjectId(tenantId) }).exec();
    }

    // --- Transitions ---
    async createTransition(createTransitionDto: any, tenantId: string): Promise<WorkflowTransition> {
        const { fromState, toState, allowedRoles } = createTransitionDto;

        // verify states exist for this tenant
        const from = await this.stateModel.findOne({ _id: new Types.ObjectId(fromState), tenantId: new Types.ObjectId(tenantId) });
        const to = await this.stateModel.findOne({ _id: new Types.ObjectId(toState), tenantId: new Types.ObjectId(tenantId) });
        if (!from || !to) throw new BadRequestException('Invalid fromState or toState');

        // check for existing transition
        const existingTransition = await this.transitionModel.findOne({
            fromState: new Types.ObjectId(fromState),
            toState: new Types.ObjectId(toState),
            tenantId: new Types.ObjectId(tenantId)
        });

        if (existingTransition) {
            throw new BadRequestException('A transition between these states already exists.');
        }

        const createdTransition = new this.transitionModel({
            fromState: new Types.ObjectId(fromState),
            toState: new Types.ObjectId(toState),
            allowedRoles: allowedRoles.map((r: string) => new Types.ObjectId(r)),
            tenantId: new Types.ObjectId(tenantId),
        });
        return createdTransition.save();
    }

    async findAllTransitions(tenantId: string): Promise<any[]> {
        return this.transitionModel.aggregate([
            { $match: { tenantId: new Types.ObjectId(tenantId) } },
            {
                $lookup: {
                    from: 'workflowstates',
                    localField: 'fromState',
                    foreignField: '_id',
                    as: 'fromStateDoc'
                }
            },
            {
                $lookup: {
                    from: 'workflowstates',
                    localField: 'toState',
                    foreignField: '_id',
                    as: 'toStateDoc'
                }
            },
            {
                $lookup: {
                    from: 'roles',
                    localField: 'allowedRoles',
                    foreignField: '_id',
                    as: 'allowedRolesDocs'
                }
            },
            {
                $project: {
                    _id: 1,
                    fromState: { $arrayElemAt: ['$fromStateDoc', 0] },
                    toState: { $arrayElemAt: ['$toStateDoc', 0] },
                    allowedRoles: '$allowedRolesDocs',
                    tenantId: 1,
                    createdAt: 1,
                    updatedAt: 1
                }
            }
        ]).exec();
    }

    // --- Logic ---
    async getAvailableTransitions(stateId: string, roleId: string, tenantId: string): Promise<WorkflowTransition[]> {
        return this.transitionModel.find({
            fromState: new Types.ObjectId(stateId),
            tenantId: new Types.ObjectId(tenantId),
            allowedRoles: new Types.ObjectId(roleId)
        }).exec();
    }

    async canTransition(fromStateId: string, toStateId: string, roleId: string, tenantId: string): Promise<boolean> {
        const transition = await this.transitionModel.findOne({
            fromState: new Types.ObjectId(fromStateId),
            toState: new Types.ObjectId(toStateId),
            tenantId: new Types.ObjectId(tenantId),
            allowedRoles: new Types.ObjectId(roleId)
        }).exec();
        return !!transition;
    }
}
