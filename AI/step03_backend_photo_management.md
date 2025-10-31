# Step 3: Photo Management and Conversion Pipeline

## Objectives
- Enable photo upload, storage, and JSON-based metadata management in the backend
- Integrate ImageMagick-based conversion tailored to each picture frame's specifications
- Ensure converted assets remain synced with frame assignments

## Key Tasks
- Create API endpoints for photo CRUD operations with multipart upload handling
- Store originals in `assets/original` and manage metadata records (format, size, upload date) within JSON files
- Implement conversion service using `imagemagick` Node.js bindings; support grayscale and tri-color e-ink outputs
- Generate frame-specific derivatives (resolution, palette) when a photo is assigned to a frame
- Version converted assets and track their source photo + frame associations via JSON metadata updates
- Build retryable job or queue mechanism for conversion tasks to avoid blocking HTTP requests
- Add validation and error handling for unsupported formats or conversion failures
- Write automated tests covering upload, conversion, and asset retrieval workflows

## Deliverables
- Photo management API with conversion pipeline wired to frame assignments
- Persisted assets with deterministic file naming, JSON metadata, and clean-up routines
- Test suite validating conversion logic and storage consistency
