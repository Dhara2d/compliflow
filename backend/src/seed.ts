import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Model } from 'mongoose';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Organisation } from './modules/organisation/organisation.schema';
import { Role } from './modules/roles/role.schema';
import { User } from './modules/users/user.schema';
import { WorkflowState, WorkflowTransition } from './modules/workflows/workflow.schema';
import { Issue } from './modules/issues/issue.schema';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);

    const orgModel = app.get<Model<Organisation>>(getModelToken(Organisation.name));
    const roleModel = app.get<Model<Role>>(getModelToken(Role.name));
    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const stateModel = app.get<Model<WorkflowState>>(getModelToken(WorkflowState.name));
    const transitionModel = app.get<Model<WorkflowTransition>>(getModelToken(WorkflowTransition.name));
    const issueModel = app.get<Model<Issue>>(getModelToken(Issue.name));

    console.log('Clearing existing data...');
    await orgModel.deleteMany({});
    await roleModel.deleteMany({});
    await userModel.deleteMany({});
    await stateModel.deleteMany({});
    await transitionModel.deleteMany({});
    await issueModel.deleteMany({});

    console.log('Seeding Mock Organisation...');
    const org = await orgModel.create({ name: 'Acme Corp' });

    console.log('Seeding Default Roles...');
    const adminRole = await roleModel.create({
        tenantId: org._id,
        name: 'Admin',
        permissions: ['issue:create', 'issue:transition', 'workflow:manage', 'users:manage']
    });
    const managerRole = await roleModel.create({
        tenantId: org._id,
        name: 'Manager',
        permissions: ['issue:create', 'issue:transition']
    });
    const reviewerRole = await roleModel.create({
        tenantId: org._id,
        name: 'Reviewer',
        permissions: ['issue:transition']
    });
    const regularRole = await roleModel.create({
        tenantId: org._id,
        name: 'User',
        permissions: ['issue:create']
    });

    console.log('Seeding Default Users...');
    const passwordHash = await bcrypt.hash('password123', 10);
    const user = await userModel.create({
        tenantId: org._id,
        email: 'admin@acmecorp.com',
        passwordHash: passwordHash,
        roleId: adminRole._id,
        isActive: true
    });
    const managerUser = await userModel.create({
        tenantId: org._id,
        email: 'manager@acmecorp.com',
        passwordHash: passwordHash,
        roleId: managerRole._id,
        isActive: true
    });
    const reviewerUser = await userModel.create({
        tenantId: org._id,
        email: 'reviewer@acmecorp.com',
        passwordHash: passwordHash,
        roleId: reviewerRole._id,
        isActive: true
    });

    const regularUser = await userModel.create({
        tenantId: org._id,
        email: 'regular@acmecorp.com',
        passwordHash: passwordHash,
        roleId: regularRole._id,
        isActive: true
    });


    console.log('Seeding Workflow...');
    const stateDraft = await stateModel.create({ name: 'Draft', tenantId: org._id, isInitial: true, isFinal: false });
    const stateSubmitted = await stateModel.create({ name: 'Submitted', tenantId: org._id, isInitial: false, isFinal: false });
    const stateUnderReview = await stateModel.create({ name: 'Under Review', tenantId: org._id, isInitial: false, isFinal: false });
    const stateApproved = await stateModel.create({ name: 'Approved', tenantId: org._id, isInitial: false, isFinal: true });

    await transitionModel.create({
        tenantId: org._id,
        fromState: stateDraft._id,
        toState: stateSubmitted._id,
        allowedRoles: [adminRole._id, regularRole._id, managerRole._id]
    });
    await transitionModel.create({
        tenantId: org._id,
        fromState: stateSubmitted._id,
        toState: stateUnderReview._id,
        allowedRoles: [adminRole._id, managerRole._id, reviewerRole._id]
    });
    await transitionModel.create({
        tenantId: org._id,
        fromState: stateUnderReview._id,
        toState: stateApproved._id,
        allowedRoles: [adminRole._id, managerRole._id]
    });

    console.log('Seeding Issues...');
    const now = new Date();
    const pastDate = new Date(now.getTime() - (24 * 60 * 60 * 1000)); // 1 day ago
    const futureDate = new Date(now.getTime() + (24 * 60 * 60 * 1000)); // 1 day in the future

    await issueModel.create({
        title: 'Safety Training Incident',
        description: 'Mock incident for testing state logic',
        tenantId: org._id,
        category: 'Safety',
        createdBy: user._id,
        workflowState: stateDraft._id,
        dueDate: futureDate,
        isOverdue: false
    });

    await issueModel.create({
        title: 'Overdue Quality Check',
        description: 'This is mocked to be past its due date to verify SLA tracking',
        tenantId: org._id,
        category: 'Quality Assurance',
        createdBy: user._id,
        workflowState: stateUnderReview._id,
        dueDate: pastDate,
        isOverdue: false // Let the cron job mark it as overdue
    });

    console.log('Seeding complete! Users created: admin, manager, reviewer @acmecorp.com / password123');
    await app.close();
}
bootstrap();
