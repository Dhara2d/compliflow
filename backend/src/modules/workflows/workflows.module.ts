import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WorkflowsController } from './workflows.controller';
import { WorkflowsService } from './workflows.service';
import { WorkflowState, WorkflowStateSchema, WorkflowTransition, WorkflowTransitionSchema } from './workflow.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: WorkflowState.name, schema: WorkflowStateSchema },
            { name: WorkflowTransition.name, schema: WorkflowTransitionSchema },
        ]),
    ],
    controllers: [WorkflowsController],
    providers: [WorkflowsService],
    exports: [WorkflowsService],
})
export class WorkflowsModule { }
