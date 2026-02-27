import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Request } from '@nestjs/common';
import { IssuesService } from './issues.service';
import { SlaService } from './sla.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('issues')
export class IssuesController {
    constructor(
        private readonly issuesService: IssuesService,
        private readonly slaService: SlaService
    ) { }

    @Get('sla/stats')
    getSlaStats(@Request() req: any) {
        return this.slaService.getSlaStats(req.user.tenantId);
    }

    @Post()
    create(@Body() createIssueDto: any, @Request() req: any) {
        return this.issuesService.create(createIssueDto, req.user.tenantId, req.user.userId);
    }

    @Get()
    findAll(@Request() req: any) {
        return this.issuesService.findAll(req.user.tenantId);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Request() req: any) {
        return this.issuesService.findOne(id, req.user.tenantId);
    }

    @Put(':id')
    update(@Param('id') id: string, @Body() updateIssueDto: any, @Request() req: any) {
        return this.issuesService.update(id, req.user.tenantId, req.user.userId, updateIssueDto, req.user.roleId);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Request() req: any) {
        return this.issuesService.remove(id, req.user.tenantId, req.user.userId);
    }
}
