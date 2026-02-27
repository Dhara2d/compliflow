import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IssuesController } from './issues.controller';
import { IssuesService } from './issues.service';
import { SlaService } from './sla.service';
import { Issue, IssueSchema } from './issue.schema';
import { AuditModule } from '../audit/audit.module';
import { EventsModule } from '../events/events.module';

import { WorkflowsModule } from '../workflows/workflows.module';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: Issue.name, schema: IssueSchema }]),
        AuditModule,
        EventsModule,
        WorkflowsModule,
    ],
    controllers: [IssuesController],
    providers: [IssuesService, SlaService],
    exports: [IssuesService, SlaService],
})
export class IssuesModule { }
