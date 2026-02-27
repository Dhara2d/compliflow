# 🧱 1. MODULE STRUCTURE (NestJS)

```ts
modules/
  auth/
  users/
  organisation/
  roles/

  issues/
  workflow/
  audit/

  sla/
  ai/

  websocket/ (optional)
  dashboard/ (optional)
```

---

# 🗄️ 2. CORE COLLECTIONS + SCHEMAS

---

## 🏢 1. Organisation (Multi-Tenant Root)

```ts
// organisation.schema.ts
{
  _id: ObjectId,
  name: string,
  createdAt: Date,
  updatedAt: Date
}
```

```ts
export interface Organisation {
  _id: string;
  name: string;
}
```

---

## 👤 2. User

```ts
{
  _id: ObjectId,
  tenantId: ObjectId,   // 🔥 IMPORTANT
  email: string,
  password: string,
  roleId: ObjectId,
  isActive: boolean,
  createdAt: Date
}
```

```ts
export interface User {
  _id: string;
  tenantId: string;
  email: string;
  roleId: string;
}
```

---

## 🔐 3. Role + Permissions (RBAC)

### Role

```ts
{
  _id: ObjectId,
  tenantId: ObjectId,
  name: "Admin" | "Manager" | "Reviewer" | "User",
  permissions: string[]
}
```

```ts
export interface Role {
  _id: string;
  tenantId: string;
  name: string;
  permissions: string[];
}
```

👉 Example permissions:

```ts
[
  "issue:create",
  "issue:transition",
  "workflow:manage"
]
```

---

## ⚙️ 4. Workflow (Configurable Engine)

### Workflow

```ts
{
  _id: ObjectId,
  tenantId: ObjectId,
  name: string,
  states: string[], // ["Draft", "Submitted", ...]
  initialState: string,
  isActive: boolean
}
```

---

### Workflow Transition (🔥 CORE)

```ts
{
  _id: ObjectId,
  workflowId: ObjectId,
  fromState: string,
  toState: string,
  allowedRoles: ObjectId[], // Role IDs
  conditions?: object // optional future extension
}
```

```ts
export interface WorkflowTransition {
  fromState: string;
  toState: string;
  allowedRoles: string[];
}
```

---

## 🧾 5. Issue (MAIN ENTITY)

```ts
{
  _id: ObjectId,
  tenantId: ObjectId,

  title: string,
  description: string,

  category: string,
  severity: "Low" | "Medium" | "High" | "Critical",

  status: string, // 🔥 dynamic from workflow
  workflowId: ObjectId,

  createdBy: ObjectId,
  assignedTo: ObjectId,

  dueDate: Date,
  isOverdue: boolean,

  aiSummaryVersions: [
    {
      version: number,
      summary: string,
      createdAt: Date
    }
  ],

  createdAt: Date,
  updatedAt: Date
}
```

```ts
export interface Issue {
  _id: string;
  tenantId: string;

  title: string;
  description: string;

  status: string;
  workflowId: string;

  createdBy: string;
  assignedTo?: string;

  dueDate?: Date;
  isOverdue: boolean;
}
```

---

## 📜 6. Audit Log (IMMUTABLE)

```ts
{
  _id: ObjectId,
  tenantId: ObjectId,

  entityType: "ISSUE",
  entityId: ObjectId,

  action: "STATUS_CHANGE" | "UPDATE",

  performedBy: ObjectId,

  changes: {
    field: string,
    from: any,
    to: any
  }[],

  timestamp: Date
}
```

```ts
export interface AuditLog {
  entityId: string;
  action: string;
  performedBy: string;
  changes: {
    field: string;
    from: any;
    to: any;
  }[];
}
```

👉 🔥 Important:

* Never update logs → **append only**

---

## ⏱️ 7. SLA (Optional Collection)

👉 You can avoid this and compute dynamically, but if needed:

```ts
{
  _id: ObjectId,
  issueId: ObjectId,
  breached: boolean,
  breachedAt: Date
}
```

---

# ⚡ 3. CORE LOGIC INTERFACES (IMPORTANT)

---

## 🔁 Workflow Engine Interface

```ts
export interface WorkflowEngine {
  canTransition(
    user: User,
    issue: Issue,
    nextState: string
  ): Promise<boolean>;

  transition(
    issueId: string,
    nextState: string,
    user: User
  ): Promise<Issue>;
}
```

---

## 🧠 AI Service Interface

```ts
export interface AIService {
  generateSummary(description: string): Promise<string>;
}
```

---

## ⏱️ SLA Service

```ts
export interface SLAService {
  checkAndMarkOverdue(): Promise<void>;
}
```

---

## 📜 Audit Service

```ts
export interface AuditService {
  logChange(data: {
    entityId: string;
    userId: string;
    changes: any[];
  }): Promise<void>;
}
```

---

# 🔥 4. KEY DESIGN DECISIONS (Say This in Interview)

### 1. Multi-tenancy

* Every collection has `tenantId`
* Enforced via middleware / guards

---

### 2. Workflow is DB-driven

* No hardcoded states
* Fully configurable

---

### 3. Audit is immutable

* Append-only logs
* Compliance-ready

---

### 4. Loose coupling

* Issue module doesn’t know workflow logic
* Uses workflow service

---

# 🏁 FINAL STRUCTURE (MENTAL MODEL)

```
User → creates Issue
       ↓
Workflow Engine → validates transition
       ↓
Issue updated
       ↓
Audit log written
       ↓
SLA monitored
       ↓
AI enhances data
```
