import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AuditLogDocument = AuditLog & Document;

@Schema({ timestamps: true })
export class AuditLog {
    @Prop({ type: Types.ObjectId, required: true, ref: 'Organisation' })
    tenantId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, required: true, ref: 'Issue' })
    issueId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, required: true, ref: 'User' })
    userId: Types.ObjectId;

    @Prop({ required: true })
    action: string; // e.g., 'STATUS_CHANGE', 'ISSUE_CREATED'

    @Prop({ type: Object })
    previousValue: any;

    @Prop({ type: Object })
    newValue: any;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
