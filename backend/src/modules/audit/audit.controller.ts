import { Controller, Get, Param, Request, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('audit')
export class AuditController {
    constructor(private readonly auditService: AuditService) { }

    @Get('issue/:issueId')
    async getLogsForIssue(@Request() req: any, @Param('issueId') issueId: string) {
        const tenantId = req.user.tenantId;
        return this.auditService.getLogsForIssue(tenantId, issueId);
    }
}
