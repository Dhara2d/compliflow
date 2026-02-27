import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { OrganisationModule } from './modules/organisation/organisation.module';
import { RolesModule } from './modules/roles/roles.module';
import { IssuesModule } from './modules/issues/issues.module';
import { WorkflowsModule } from './modules/workflows/workflows.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditModule } from './modules/audit/audit.module';
import { EventsModule } from './modules/events/events.module';
import { AiModule } from './modules/ai/ai.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://localhost:27017/compliflow'),
    ScheduleModule.forRoot(),
    AuthModule,
    UsersModule,
    OrganisationModule,
    RolesModule,
    IssuesModule,
    WorkflowsModule,
    AuditModule,
    EventsModule,
    AiModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
