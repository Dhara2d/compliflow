import { Controller, Post, Param, UseGuards, Request } from '@nestjs/common';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
    constructor(private readonly aiService: AiService) { }

    @Post('issue/:issueId/summarize')
    async summarizeIssue(@Request() req: any, @Param('issueId') issueId: string) {
        const tenantId = req.user.tenantId;
        const userId = req.user.userId;
        return this.aiService.generateRootCauseSummary(tenantId, issueId, userId);
    }
}
