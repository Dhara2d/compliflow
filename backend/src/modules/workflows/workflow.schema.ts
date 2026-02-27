import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type WorkflowStateDocument = WorkflowState & Document;

@Schema({ timestamps: true })
export class WorkflowState {
    @Prop({ required: true })
    name: string;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Organisation', required: true })
    tenantId: Types.ObjectId;

    @Prop({ default: false })
    isInitial: boolean;

    @Prop({ default: false })
    isFinal: boolean;
}

export const WorkflowStateSchema = SchemaFactory.createForClass(WorkflowState);

export type WorkflowTransitionDocument = WorkflowTransition & Document;

@Schema({ timestamps: true })
export class WorkflowTransition {
    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'WorkflowState', required: true })
    fromState: Types.ObjectId;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'WorkflowState', required: true })
    toState: Types.ObjectId;

    @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Role' }], required: true })
    allowedRoles: Types.ObjectId[];

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Organisation', required: true })
    tenantId: Types.ObjectId;
}

export const WorkflowTransitionSchema = SchemaFactory.createForClass(WorkflowTransition);
