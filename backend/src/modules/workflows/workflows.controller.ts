import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { WorkflowsService } from './workflows.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('workflows')
export class WorkflowsController {
    constructor(private readonly workflowsService: WorkflowsService) { }

    @Post('states')
    createState(@Body() createStateDto: any, @Request() req: any) {
        return this.workflowsService.createState(createStateDto, req.user.tenantId);
    }

    @Get('states')
    findAllStates(@Request() req: any) {
        return this.workflowsService.findAllStates(req.user.tenantId);
    }

    @Post('transitions')
    createTransition(@Body() createTransitionDto: any, @Request() req: any) {
        return this.workflowsService.createTransition(createTransitionDto, req.user.tenantId);
    }

    @Get('transitions')
    findAllTransitions(@Request() req: any) {
        return this.workflowsService.findAllTransitions(req.user.tenantId);
    }

    @Get('available/:stateId')
    getAvailableTransitions(@Param('stateId') stateId: string, @Request() req: any) {
        return this.workflowsService.getAvailableTransitions(stateId, req.user.roleId, req.user.tenantId);
    }
}
