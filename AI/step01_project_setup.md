# Step 1: Project Setup and Infrastructure

## Objectives
- Establish development environment for Node.js + ExpressJS backend and React + MUI frontend
- Define repository structure, shared conventions, and configuration management
- Provision local asset storage and JSON-based metadata directories, then prepare deployment pipeline skeleton

## Key Tasks
- Choose runtime versions (Node.js, npm), initialize package.json, and document prerequisites
- Scaffold Node.js + Express project with middleware support, persistence strategy, and environment variable loading
- Define JSON file persistence layout (e.g., `data/frames.json`, `data/photos.json`) and document schema expectations
- Create shared asset directories (`assets/original`, `assets/converted`) with .gitignore rules
- Initialize frontend with Vite + MUI setup, apply linting/formatting standards across repo
- Configure monorepo tooling (workspace scripts, shared TypeScript types if applicable)
- Draft developer onboarding README detailing setup, run, and debug instructions

## Deliverables
- Repository structure with backend and frontend workspaces initialized
- Documented environment configuration and run scripts
- Baseline CI jobs for linting/build checks (optional but recommended)
