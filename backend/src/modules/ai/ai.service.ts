import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { IssuesService } from '../issues/issues.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiService {
    private ai: GoogleGenAI;
    private readonly logger = new Logger(AiService.name);

    constructor(
        private readonly issuesService: IssuesService,
        private readonly configService: ConfigService,
    ) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY');
        if (!apiKey) {
            this.logger.warn('GEMINI_API_KEY is not defined. AI functions will fail or require mocking.');
        }
        this.ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key' });
    }

    async generateRootCauseSummary(tenantId: string, issueId: string, userId: string): Promise<any> {
        const issue = await this.issuesService.findOne(issueId, tenantId);
        if (!issue) {
            throw new NotFoundException('Issue not found');
        }

        const prompt = `Analyze the following issue and provide a concise root cause summary.\n\nTitle: ${issue.title}\nDescription: ${issue.description}\n\nRoot Cause Summary:`;

        let summaryText = '';
        try {
            const response = await this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            summaryText = response.text || '[No text returned by AI]';
        } catch (error) {
            this.logger.error('Failed to generate content from Gemini', error);
            // Fallback for missing API Key or network issues during local testing
            summaryText = `[MOCK AI SUMMARY] Based on the description "${issue.description}", the root cause appears to be a systemic integration failure requiring further investigation.`;
        }

        // Append to the rootCauseSummaries array
        const updatedIssue = await this.issuesService.update(
            issueId,
            tenantId,
            userId,
            {
                $push: { rootCauseSummaries: { text: summaryText, timestamp: new Date() } }
            }
        );

        return updatedIssue;
    }
}
