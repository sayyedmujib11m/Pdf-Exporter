import type { NotionPage } from '../types';

/**
 * Creates a sample tree that demonstrates all supported formatting.
 */
export function createSampleTree(): NotionPage[] {
  return [
    {
      id: 'sample-1',
      title: 'Project Documentation',
      htmlContent: `
        <div class="page-body">
          <h1>Project Documentation</h1>
          <p>Welcome to the comprehensive project documentation. This guide covers architecture, API references, deployment procedures, and more.</p>
          
          <div style="background: #dbeafe; padding: 16px; border-radius: 6px; border-left: 4px solid #3b82f6; margin: 16px 0;">
            <strong>ℹ️ Info:</strong> This documentation is auto-generated from our Notion workspace and reflects the latest updates as of the export date.
          </div>
          
          <h2>Quick Overview</h2>
          <p>Our project is built with a microservices architecture using modern technologies:</p>
          
          <ul>
            <li><strong>Frontend:</strong> React + TypeScript with Vite</li>
            <li><strong>Backend:</strong> Node.js with Express</li>
            <li><strong>Database:</strong> PostgreSQL 15</li>
            <li><strong>Caching:</strong> Redis for session and data caching</li>
          </ul>
          
          <h2>System Status</h2>
          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Technology</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Frontend</td>
                <td>React + TypeScript</td>
                <td>✅ Production</td>
              </tr>
              <tr>
                <td>Backend API</td>
                <td>Node.js + Express</td>
                <td>✅ Production</td>
              </tr>
              <tr>
                <td>Database</td>
                <td>PostgreSQL 15</td>
                <td>✅ Production</td>
              </tr>
              <tr>
                <td>Cache Layer</td>
                <td>Redis</td>
                <td>🔄 Beta</td>
              </tr>
            </tbody>
          </table>
        </div>
      `,
      path: 'Project Documentation.html',
      depth: 0,
      parentId: null,
      children: [
        {
          id: 'sample-1-1',
          title: 'Architecture',
          htmlContent: `
            <div class="page-body">
              <h2>System Architecture</h2>
              <p>Our platform follows a <strong>layered microservices architecture</strong> with clear separation of concerns.</p>
              
              <h3>Core Principles</h3>
              <ul>
                <li><strong>Loose Coupling</strong> — Services communicate via message queues and REST APIs</li>
                <li><strong>High Availability</strong> — All services are deployed across multiple availability zones</li>
                <li><strong>Observability</strong> — Structured logging, distributed tracing, and metrics collection</li>
                <li><strong>Security First</strong> — Zero-trust networking with mTLS between services</li>
              </ul>
              
              <div style="background: #dcfce7; padding: 16px; border-radius: 6px; border-left: 4px solid #22c55e; margin: 16px 0;">
                <strong>✅ Best Practice:</strong> Always deploy services with at least 2 replicas for high availability.
              </div>
              
              <h3>Service Map</h3>
              <pre><code>┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Frontend   │────▶│   API Gateway │────▶│  Auth Service│
└─────────────┘     └──────┬───────┘     └─────────────┘
                           │
                    ┌──────┴───────┐
                    │              │
              ┌─────▼─────┐ ┌─────▼─────┐
              │ User Svc   │ │ Data Svc  │
              └─────┬─────┘ └─────┬─────┘
                    │              │
              ┌─────▼──────────────▼─────┐
              │       PostgreSQL          │
              └──────────────────────────┘</code></pre>
            </div>
          `,
          path: 'Project Documentation/Architecture.html',
          depth: 1,
          parentId: 'sample-1',
          children: [
            {
              id: 'sample-1-1-1',
              title: 'Database Schema',
              htmlContent: `
                <div class="page-body">
                  <h3>Database Schema</h3>
                  <p>Our database uses a <em>normalized schema</em> with strategic denormalization for read-heavy queries.</p>
                  
                  <h4>Users Table</h4>
                  <pre><code>CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       VARCHAR(255) UNIQUE NOT NULL,
  name        VARCHAR(255) NOT NULL,
  role        VARCHAR(50) DEFAULT 'user',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);</code></pre>

                  <h4>Documents Table</h4>
                  <pre><code>CREATE TABLE documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(500) NOT NULL,
  content     JSONB NOT NULL DEFAULT '{}',
  published   BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_owner ON documents(owner_id);
CREATE INDEX idx_documents_content ON documents USING GIN(content);</code></pre>

                  <h4>Index Strategy</h4>
                  <ol>
                    <li><code>idx_users_email</code> — Unique B-tree index for login lookups</li>
                    <li><code>idx_documents_owner</code> — Foreign key index for user documents</li>
                    <li><code>idx_documents_content</code> — GIN index for JSONB full-text search</li>
                  </ol>
                </div>
              `,
              path: 'Project Documentation/Architecture/Database Schema.html',
              depth: 2,
              parentId: 'sample-1-1',
              children: [],
            },
            {
              id: 'sample-1-1-2',
              title: 'API Design',
              htmlContent: `
                <div class="page-body">
                  <h3>API Design Guidelines</h3>
                  <p>All APIs follow <strong>RESTful conventions</strong> with consistent error handling and pagination.</p>
                  
                  <div style="background: #dcfce7; padding: 16px; border-radius: 6px; border-left: 4px solid #22c55e; margin: 16px 0;">
                    <strong>✅ Best Practice:</strong> Always version your APIs using URL path versioning (e.g., <code>/api/v1/users</code>).
                  </div>
                  
                  <h4>Endpoints</h4>
                  <table>
                    <thead>
                      <tr>
                        <th>Method</th>
                        <th>Path</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td><code>GET</code></td><td>/api/v1/users</td><td>List all users (paginated)</td></tr>
                      <tr><td><code>POST</code></td><td>/api/v1/users</td><td>Create a new user</td></tr>
                      <tr><td><code>GET</code></td><td>/api/v1/users/:id</td><td>Get user by ID</td></tr>
                      <tr><td><code>PUT</code></td><td>/api/v1/users/:id</td><td>Update user</td></tr>
                      <tr><td><code>DELETE</code></td><td>/api/v1/users/:id</td><td>Delete user</td></tr>
                    </tbody>
                  </table>
                  
                  <h4>Error Response Format</h4>
                  <pre><code>{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid email format",
    "details": [
      { "field": "email", "message": "Must be a valid email" }
    ]
  }
}</code></pre>
                </div>
              `,
              path: 'Project Documentation/Architecture/API Design.html',
              depth: 2,
              parentId: 'sample-1-1',
              children: [],
            },
          ],
        },
        {
          id: 'sample-1-2',
          title: 'Getting Started',
          htmlContent: `
            <div class="page-body">
              <h2>Getting Started</h2>
              <p>Follow these steps to set up your local development environment.</p>
              
              <h3>Prerequisites</h3>
              <ul>
                <li>Node.js 18+ and npm 9+</li>
                <li>Docker and Docker Compose</li>
                <li>PostgreSQL 15 (or use the Docker setup)</li>
                <li>Git</li>
              </ul>
              
              <h3>Installation Steps</h3>
              <pre><code># 1. Clone the repository
git clone https://github.com/org/project.git
cd project

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env

# 4. Start the database
docker-compose up -d postgres redis

# 5. Run migrations
npm run db:migrate

# 6. Start the development server
npm run dev</code></pre>

              <div style="background: #fef3c7; padding: 16px; border-radius: 6px; border-left: 4px solid #f59e0b; margin: 16px 0;">
                <strong>⚠️ Warning:</strong> Make sure port 3000 is not in use before starting the development server. You can change the port in your <code>.env</code> file.
              </div>
              
              <h3>Setup Checklist</h3>
              <ul>
                <li><input type="checkbox" checked /> Clone repository</li>
                <li><input type="checkbox" checked /> Install dependencies</li>
                <li><input type="checkbox" checked /> Configure environment</li>
                <li><input type="checkbox" /> Start database services</li>
                <li><input type="checkbox" /> Run migrations</li>
                <li><input type="checkbox" /> Start dev server</li>
              </ul>
            </div>
          `,
          path: 'Project Documentation/Getting Started.html',
          depth: 1,
          parentId: 'sample-1',
          children: [],
        },
        {
          id: 'sample-1-3',
          title: 'Deployment Guide',
          htmlContent: `
            <div class="page-body">
              <h2>Deployment Guide</h2>
              <p>This guide covers deploying the application to production environments using Docker and Kubernetes.</p>
              
              <h3>Pre-Deployment Checklist</h3>
              <ul>
                <li><input type="checkbox" checked /> All tests passing in CI/CD pipeline</li>
                <li><input type="checkbox" checked /> Database migrations reviewed and approved</li>
                <li><input type="checkbox" checked /> Environment variables configured in production</li>
                <li><input type="checkbox" /> Health check endpoints verified</li>
                <li><input type="checkbox" /> Rollback plan documented</li>
              </ul>
              
              <div style="background: #fee2e2; padding: 16px; border-radius: 6px; border-left: 4px solid #ef4444; margin: 16px 0;">
                <strong>❌ Critical:</strong> Never deploy to production without running the full test suite and getting approval from at least one other engineer.
              </div>
              
              <h3>Docker Deployment</h3>
              <pre><code># Build the production image
docker build -t myapp:latest -f Dockerfile.prod .

# Run with Docker Compose
docker-compose -f docker-compose.prod.yml up -d

# Verify deployment
curl -f http://localhost:3000/health || exit 1

# Check logs
docker-compose logs -f app</code></pre>

              <blockquote>
                <p>"Always verify the health check endpoint after deployment before routing traffic to the new version."</p>
              </blockquote>
            </div>
          `,
          path: 'Project Documentation/Deployment Guide.html',
          depth: 1,
          parentId: 'sample-1',
          children: [
            {
              id: 'sample-1-3-1',
              title: 'CI/CD Pipeline',
              htmlContent: `
                <div class="page-body">
                  <h3>CI/CD Pipeline</h3>
                  <p>Our continuous integration and deployment pipeline automates the entire release process using GitHub Actions.</p>
                  
                  <h4>Pipeline Stages</h4>
                  <ol>
                    <li><strong>Lint & Format</strong> — ESLint + Prettier checks</li>
                    <li><strong>Unit Tests</strong> — Jest with &gt;90% coverage requirement</li>
                    <li><strong>Integration Tests</strong> — API tests against test database</li>
                    <li><strong>Build</strong> — Docker image build and push to registry</li>
                    <li><strong>Deploy to Staging</strong> — Automatic deployment on merge to main</li>
                    <li><strong>Deploy to Production</strong> — Manual approval required</li>
                  </ol>
                  
                  <h4>Pipeline Configuration</h4>
                  <pre><code>name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run lint
      - run: npm test -- --coverage
      
  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to staging
        run: ./scripts/deploy.sh staging</code></pre>
                  
                  <div style="background: #dbeafe; padding: 16px; border-radius: 6px; border-left: 4px solid #3b82f6; margin: 16px 0;">
                    <strong>💡 Tip:</strong> Use environment protection rules in GitHub to require manual approval for production deployments.
                  </div>
                </div>
              `,
              path: 'Project Documentation/Deployment Guide/CI CD Pipeline.html',
              depth: 2,
              parentId: 'sample-1-3',
              children: [],
            },
          ],
        },
      ],
    },
    {
      id: 'sample-2',
      title: 'Meeting Notes',
      htmlContent: `
        <div class="page-body">
          <h1>Meeting Notes</h1>
          <p>Collection of weekly team meeting notes and action items.</p>
          
          <h2>Meeting Format</h2>
          <p>Each meeting follows this standard structure:</p>
          <ol>
            <li>Quick status updates from each team member (5 min)</li>
            <li>Review of action items from last meeting (5 min)</li>
            <li>Discussion of current blockers (10 min)</li>
            <li>New business and planning (10 min)</li>
            <li>Assign new action items (5 min)</li>
          </ol>
          
          <hr />
          
          <p>See the sub-pages for individual meeting notes.</p>
        </div>
      `,
      path: 'Meeting Notes.html',
      depth: 0,
      parentId: null,
      children: [
        {
          id: 'sample-2-1',
          title: 'Sprint 42 Kickoff',
          htmlContent: `
            <div class="page-body">
              <h2>Sprint 42 Kickoff</h2>
              <p><strong>Date:</strong> January 15, 2025<br />
              <strong>Attendees:</strong> Alice, Bob, Carol, Dave</p>
              
              <h3>Sprint Goals</h3>
              <ul>
                <li><input type="checkbox" checked /> Complete user authentication migration</li>
                <li><input type="checkbox" checked /> Launch beta of new dashboard</li>
                <li><input type="checkbox" /> Fix top 5 customer-reported bugs</li>
              </ul>
              
              <h3>Action Items</h3>
              <table>
                <thead>
                  <tr>
                    <th>Owner</th>
                    <th>Task</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Alice</td><td>Auth migration PR</td><td>Jan 20</td><td>✅ Done</td></tr>
                  <tr><td>Bob</td><td>Dashboard wireframes</td><td>Jan 18</td><td>✅ Done</td></tr>
                  <tr><td>Carol</td><td>Bug triage & fixes</td><td>Jan 22</td><td>🔄 In Progress</td></tr>
                  <tr><td>Dave</td><td>Load testing</td><td>Jan 25</td><td>⏳ Pending</td></tr>
                </tbody>
              </table>
            </div>
          `,
          path: 'Meeting Notes/Sprint 42 Kickoff.html',
          depth: 1,
          parentId: 'sample-2',
          children: [],
        },
        {
          id: 'sample-2-2',
          title: 'Sprint 42 Retrospective',
          htmlContent: `
            <div class="page-body">
              <h2>Sprint 42 Retrospective</h2>
              <p><strong>Date:</strong> January 29, 2025</p>
              
              <h3>What went well 🎉</h3>
              <ul>
                <li>Auth migration completed ahead of schedule</li>
                <li>Zero downtime deployment achieved</li>
                <li>Great cross-team collaboration on the dashboard</li>
                <li>New testing framework reduced bugs by 40%</li>
              </ul>
              
              <h3>What could improve 🔧</h3>
              <ul>
                <li>Need better test coverage for edge cases</li>
                <li>Documentation lagging behind features</li>
                <li>Some meetings ran over time</li>
              </ul>
              
              <div style="background: #dbeafe; padding: 16px; border-radius: 6px; border-left: 4px solid #3b82f6; margin: 16px 0;">
                <strong>💡 Insight:</strong> Consider adding automated documentation generation to the CI/CD pipeline. This would ensure docs stay in sync with code changes.
              </div>
              
              <h3>Action Items for Next Sprint</h3>
              <ul>
                <li><input type="checkbox" /> Set up automated doc generation</li>
                <li><input type="checkbox" /> Add 30-minute time boxes to all meetings</li>
                <li><input type="checkbox" /> Create edge case test templates</li>
              </ul>
            </div>
          `,
          path: 'Meeting Notes/Sprint 42 Retrospective.html',
          depth: 1,
          parentId: 'sample-2',
          children: [],
        },
      ],
    },
  ];
}
