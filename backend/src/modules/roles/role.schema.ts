import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RoleDocument = Role & Document;

@Schema({ timestamps: true })
export class Role {
    @Prop({ type: Types.ObjectId, ref: 'Organisation', required: true })
    tenantId: Types.ObjectId;

    @Prop({ required: true, enum: ['Admin', 'Manager', 'Reviewer', 'User'] })
    name: string;

    @Prop({ type: [String], default: [] })
    permissions: string[];
}

export const RoleSchema = SchemaFactory.createForClass(Role);
