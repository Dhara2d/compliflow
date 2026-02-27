import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ _id: false })
export class RootCauseSummary {
    @Prop({ required: true })
    text: string;

    @Prop({ default: Date.now })
    timestamp: Date;
}
export const RootCauseSummarySchema = SchemaFactory.createForClass(RootCauseSummary);

export type IssueDocument = Issue & Document;

@Schema({ timestamps: true })
export class Issue {
    @Prop({ required: true })
    title: string;

    @Prop({ required: true })
    description: string;

    @Prop()
    category?: string;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Organisation', required: true })
    tenantId: Types.ObjectId;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
    createdBy: Types.ObjectId;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
    assignee?: Types.ObjectId;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'WorkflowState' })
    workflowState: Types.ObjectId;

    @Prop()
    dueDate?: Date;

    @Prop({ default: false })
    isOverdue: boolean;

    @Prop({ type: [RootCauseSummarySchema], default: [] })
    rootCauseSummaries: RootCauseSummary[];

    @Prop()
    resolutionDate?: Date;
}

export const IssueSchema = SchemaFactory.createForClass(Issue);
