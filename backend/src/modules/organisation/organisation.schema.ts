import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OrganisationDocument = Organisation & Document;

@Schema({ timestamps: true })
export class Organisation {
  @Prop({ required: true })
  name: string;
}

export const OrganisationSchema = SchemaFactory.createForClass(Organisation);
