import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './audit-log.schema';

@Injectable()
export class AuditService {
    constructor(
        @InjectModel(AuditLog.name) private auditLogModel: Model<AuditLogDocument>,
    ) { }

    async logAction(tenantId: string, issueId: string, userId: string, action: string, previousValue?: any, newValue?: any): Promise<AuditLog> {
        const log = new this.auditLogModel({
            tenantId: new Types.ObjectId(tenantId),
            issueId: new Types.ObjectId(issueId),
            userId: new Types.ObjectId(userId),
            action,
            previousValue,
            newValue
        });
        return log.save();
    }

    async getLogsForIssue(tenantId: string, issueId: string): Promise<AuditLog[]> {
        return this.auditLogModel.find({
            tenantId: new Types.ObjectId(tenantId),
            issueId: new Types.ObjectId(issueId)
        }).sort({ createdAt: -1 }).populate('userId', 'email name role').exec();
    }
}
