import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { IssuesModule } from '../issues/issues.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule, IssuesModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule { }
