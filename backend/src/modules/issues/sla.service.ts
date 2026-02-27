import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Issue, IssueDocument } from './issue.schema';

import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class SlaService {
    private readonly logger = new Logger(SlaService.name);

    constructor(
        @InjectModel(Issue.name) private issueModel: Model<IssueDocument>,
        private readonly eventsGateway: EventsGateway,
    ) { }

    @Cron(CronExpression.EVERY_MINUTE)
    async handleCron() {
        this.logger.debug('Running SLA checks every minute');
        const now = new Date();

        // Find all issues where dueDate < now, isOverdue is false, and resolutionDate is not set
        const overdueIssues = await this.issueModel.find({
            dueDate: { $lt: now },
            isOverdue: false,
            resolutionDate: { $exists: false }
        }).exec();

        if (overdueIssues.length > 0) {
            this.logger.warn(`Found ${overdueIssues.length} newly overdue issues. Flagging them.`);

            const bulkOps = overdueIssues.map(issue => ({
                updateOne: {
                    filter: { _id: issue._id },
                    update: { isOverdue: true }
                }
            }));

            await this.issueModel.bulkWrite(bulkOps);

            overdueIssues.forEach(issue => {
                this.eventsGateway.notifyTenant(
                    issue.tenantId.toString(),
                    'sla_breached',
                    { issueId: issue._id.toString(), issueTitle: issue.title }
                );
            });
        }
    }

    // Analytics endpoints could eventually be moved to a dedicated Analytics module
    async getSlaStats(tenantId: string) {
        const tenant_id = new Types.ObjectId(tenantId);
        const total = await this.issueModel.countDocuments({ tenantId: tenant_id }).exec();
        const overdue = await this.issueModel.countDocuments({ tenantId: tenant_id, isOverdue: true }).exec();

        const resolvedIssues = await this.issueModel.find({
            tenantId: tenant_id,
            resolutionDate: { $exists: true }
        }).exec();

        const resolved = resolvedIssues.length;
        const breachPercentage = total > 0 ? (overdue / total) * 100 : 0;

        let totalResolutionTime = 0;
        resolvedIssues.forEach(issue => {
            if (issue.resolutionDate) {
                const createdAt = (issue as any).createdAt;
                if (createdAt) {
                    totalResolutionTime += issue.resolutionDate.getTime() - createdAt.getTime();
                }
            }
        });

        const averageResolutionTimeHours = resolved > 0
            ? (totalResolutionTime / resolved) / (1000 * 60 * 60)
            : 0;

        const categoryStats = await this.issueModel.aggregate([
            { $match: { tenantId: tenant_id } },
            { $group: { _id: "$category", count: { $sum: 1 } } }
        ]);

        return {
            total,
            overdue,
            resolved,
            breachPercentage: Number(breachPercentage.toFixed(2)),
            averageResolutionTimeHours: Number(averageResolutionTimeHours.toFixed(1)),
            categoryBreakdown: categoryStats.map(c => ({ category: c._id || 'Uncategorized', count: c.count }))
        };
    }
}
