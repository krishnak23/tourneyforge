# TourneyForge - Tournament Bracket Manager

## Overview

TourneyForge is a web application for organizing esports and gaming tournaments. Users can create tournaments, manage participants, generate single-elimination brackets, and track match scores in real-time. The application features a modern dark-themed UI designed for competitive gaming communities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Animations**: Framer Motion for bracket and page transitions
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **API Design**: RESTful endpoints under `/api/*`
- **Build System**: Vite for frontend, esbuild for backend bundling

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` for tables, `shared/models/auth.ts` for auth tables
- **Validation**: Zod schemas generated from Drizzle schemas via `drizzle-zod`

### Authentication
- **Method**: Replit Auth (OpenID Connect)
- **Session Storage**: PostgreSQL via `connect-pg-simple`
- **Session Management**: Express sessions with Passport.js

### Key Design Patterns
- **Shared Types**: The `shared/` directory contains schemas and route definitions used by both frontend and backend
- **API Routes Contract**: `shared/routes.ts` defines API endpoints with Zod schemas for input/output validation
- **Storage Layer**: `server/storage.ts` provides a database abstraction implementing `IStorage` interface
- **Component Library**: Full shadcn/ui component set in `client/src/components/ui/`

### Database Schema
- **users**: Authentication users (managed by Replit Auth)
- **sessions**: Session storage for authentication
- **tournaments**: Tournament metadata (name, format, status, creator)
- **participants**: Players/teams in tournaments with optional seeding
- **matches**: Individual matches with scores, round info, and bracket progression

## External Dependencies

### Database
- PostgreSQL (required, connection via `DATABASE_URL` environment variable)
- Drizzle Kit for migrations (`npm run db:push`)

### Authentication
- Replit Auth OpenID Connect provider
- Requires `ISSUER_URL`, `REPL_ID`, and `SESSION_SECRET` environment variables

### Third-Party Libraries
- **UI Components**: Radix UI primitives (dialog, dropdown, tabs, etc.)
- **Date Handling**: date-fns for tournament date formatting
- **Animations**: Framer Motion
- **HTTP Client**: Native fetch with TanStack Query wrappers

### Development Tools
- Vite dev server with HMR
- Replit-specific plugins for development banner and error overlay