import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Issue, IssueDocument } from './issue.schema';

import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';
import { WorkflowsService } from '../workflows/workflows.service';
import { BadRequestException } from '@nestjs/common';

@Injectable()
export class IssuesService {
    constructor(
        @InjectModel(Issue.name) private issueModel: Model<IssueDocument>,
        private readonly auditService: AuditService,
        private readonly eventsGateway: EventsGateway,
        private readonly workflowsService: WorkflowsService,
    ) { }

    async create(createIssueDto: any, tenantId: string, userId: string): Promise<Issue> {
        const createdIssue = new this.issueModel({
            ...createIssueDto,
            tenantId: new Types.ObjectId(tenantId),
            createdBy: new Types.ObjectId(userId),
        });
        const savedIssue = await createdIssue.save();

        await this.auditService.logAction(
            tenantId,
            savedIssue._id.toString(),
            userId,
            'CREATED',
            null,
            createIssueDto
        );

        this.eventsGateway.notifyTenant(tenantId, 'issue_created', savedIssue);

        return savedIssue;
    }

    async findAll(tenantId: string): Promise<Issue[]> {
        return this.issueModel.find({ tenantId: new Types.ObjectId(tenantId) })
            .populate('workflowState')
            .exec();
    }

    async findOne(id: string, tenantId: string): Promise<Issue> {
        const issue = await this.issueModel.findOne({ _id: new Types.ObjectId(id), tenantId: new Types.ObjectId(tenantId) })
            .populate('workflowState')
            .exec();
        if (!issue) {
            throw new NotFoundException(`Issue #${id} not found`);
        }
        return issue;
    }

    async update(id: string, tenantId: string, userId: string, updateIssueDto: any, roleId?: string): Promise<Issue> {
        const originalIssue = await this.issueModel.findOne({ _id: new Types.ObjectId(id), tenantId: new Types.ObjectId(tenantId) }).exec();

        if (!originalIssue) {
            throw new NotFoundException(`Issue #${id} not found`);
        }

        if (updateIssueDto.workflowState && originalIssue.workflowState) {
            if (updateIssueDto.workflowState === originalIssue.workflowState.toString()) {
                throw new BadRequestException('Issue is already in the selected state.');
            }

            if (!roleId) {
                throw new BadRequestException('Role ID is required to validate state transitions.');
            }
            const canTransition = await this.workflowsService.canTransition(
                originalIssue.workflowState.toString(),
                updateIssueDto.workflowState,
                roleId,
                tenantId
            );

            if (!canTransition) {
                throw new BadRequestException('Invalid or unauthorized state transition.');
            }
        }

        const existingIssue = await this.issueModel
            .findOneAndUpdate({ _id: new Types.ObjectId(id), tenantId: new Types.ObjectId(tenantId) }, updateIssueDto, { new: true })
            .populate('workflowState')
            .exec();

        if (!existingIssue) {
            throw new NotFoundException(`Issue #${id} not found after update`);
        }

        await this.auditService.logAction(
            tenantId,
            id,
            userId,
            'UPDATED',
            originalIssue.toObject(),
            existingIssue.toObject()
        );

        this.eventsGateway.notifyTenant(tenantId, 'issue_updated', existingIssue);

        return existingIssue;
    }

    async remove(id: string, tenantId: string, userId: string): Promise<any> {
        const deletedIssue = await this.issueModel
            .findOneAndDelete({ _id: new Types.ObjectId(id), tenantId: new Types.ObjectId(tenantId) })
            .exec();

        if (!deletedIssue) {
            throw new NotFoundException(`Issue #${id} not found`);
        }

        await this.auditService.logAction(
            tenantId,
            id,
            userId,
            'DELETED',
            deletedIssue.toObject(),
            null
        );

        this.eventsGateway.notifyTenant(tenantId, 'issue_deleted', { id });

        return deletedIssue;
    }
}
