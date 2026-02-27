Full Stack Developer Technical Assessment
Project Title: AI-Powered Compliance & Workflow Management
System
Build a multi-tenant Compliance & Issue Management Platform designed for regulated industries
such as MedTech, Pharma, or Manufacturing. The system should allow organizations to manage
issues, route them through configurable workflows, track SLA compliance, maintain audit trails, and
integrate AI for intelligent summaries.
1. Authentication & Authorization
• Implement JWT-based authentication.
• Support multi-tenant architecture (data isolation between organizations).
• Role-based access control (Admin, Manager, Reviewer, User).
• Fine-grained permission model.
2. Configurable Workflow Engine
• Issues move through dynamic states (Draft, Submitted, Under Review, Approved, Closed,
Rejected).
• Admin should configure states and transitions.
• Permissions should control who can move issues between states.
• Workflow logic must not be hardcoded.
3. SLA Tracking
• Each issue must have a due date.
• Display countdown timer.
• Mark issues as overdue when SLA is breached.
• Implement background job or scheduler logic.
4. Audit Trail System
• Track all status changes and updates.
• Record user, timestamp, previous value, and new value.
• Audit logs must be immutable.
5. Real-Time Collaboration
• Use WebSockets to push live updates.
• Users should see instant updates when issue status changes.
6. AI Integration
• Add 'Generate Root Cause Summary' feature.
• Send issue description to AI API.
• Store AI-generated summary with versioning.
• Implement proper error handling.
7. Dashboard & Analytics
• Pie chart: Issues by status.
• SLA breach percentage.
• Average resolution time.
• Category-based breakdown.
Technical Constraints
• Use MERN Stack OR Java Spring Boot + React.
• Dockerize backend.
• Provide API documentation (Swagger or Postman collection).
• Use proper folder architecture and environment configs.
• Provide README with architecture diagram.
Bonus (Optional)
• Implement event-driven design.
• Add file attachment with secure access.
• Implement rate limiting.
• Add meaningful unit tests.
Evaluation Criteria
Category Weight
Architecture Design 20
Database Modeling 15
Security & RBAC 15
Workflow Engine Design 20
Code Quality 10
Frontend UX & State Management 10
DevOps & Deployment 5
AI Integration 5
Total 100