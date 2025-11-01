import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import request from 'supertest';
import type { Express } from 'express';
import type { PathsConfig } from '../config';
import { ScreenColorMode } from '../types/domain';

let app: Express;
let tempRoot: string;
let framesFile: string;
let paths: PathsConfig;
let ensureStorage: () => void;
let sampleImagePath: string;

const basePayload = {
  name: 'Living Room Frame',
  description: 'Main display',
  resolution: { width: 800, height: 600 },
  colorMode: ScreenColorMode.BlackAndWhite
};

describe('Frames API', () => {
  beforeAll(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'frames-api-'));
    process.env.DATA_DIR = path.join(tempRoot, 'data');
    process.env.ASSETS_DIR = path.join(tempRoot, 'assets');

    jest.resetModules();

    sampleImagePath = path.join(tempRoot, 'sample.png');
    const sampleImageBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2NgYGD4DwABAgEAj1iKsQAAAABJRU5ErkJggg==',
      'base64'
    );
    await fs.writeFile(sampleImagePath, sampleImageBuffer);

    const configModule = await import('../config');
    paths = configModule.paths;
  // eslint-disable-next-line no-console
  console.log('frames test paths', paths);

    try {
      ({ ensureStorage } = await import('../bootstrap/ensureStorage'));
      ensureStorage();

      const appModule = await import('../app');
      const createApp = appModule.createApp ?? appModule.default;
      if (!createApp) {
        throw new Error('createApp factory not found');
      }
      app = createApp();
      framesFile = paths.framesFile;
      // eslint-disable-next-line no-console
      console.log('framesFile assigned', framesFile);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('beforeAll error', error);
      throw error;
    }
  });

  afterEach(async () => {
    // eslint-disable-next-line no-console
    console.log('framesFile in afterEach', framesFile);
    await fs.writeFile(framesFile, '[]\n', 'utf-8');
    await fs.writeFile(paths.photosFile, '[]\n', 'utf-8');
    await fs.rm(paths.originalAssetsDir, { recursive: true, force: true });
    await fs.rm(paths.convertedAssetsDir, { recursive: true, force: true });
    ensureStorage();
  });

  afterAll(async () => {
    delete process.env.DATA_DIR;
    delete process.env.ASSETS_DIR;

    if (tempRoot) {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  });

  async function createFrame(overrides: Partial<typeof basePayload> = {}) {
    const payload = { ...basePayload, ...overrides };
    const response = await request(app).post('/api/frames').send(payload);
    expect(response.status).toBe(201);
    return response.body.data;
  }

  async function uploadSamplePhoto() {
    const response = await request(app).post('/api/photos').attach('file', sampleImagePath);
    expect(response.status).toBe(201);
    return response.body.data;
  }

  test('creates a frame with valid payload', async () => {
    const response = await request(app).post('/api/frames').send(basePayload);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      name: basePayload.name,
      description: basePayload.description,
      resolution: basePayload.resolution,
  colorMode: basePayload.colorMode,
      assignedPhotoId: null,
      cropSettings: null,
      convertedPhotoPath: null,
      hasConvertedPhoto: false
    });
    expect(response.body.data.id).toBeDefined();
    expect(response.body.data.createdAt).toBeDefined();
    expect(response.body.data.updatedAt).toBeDefined();
    expect(response.body.data.photoUrl).toBe(
      `/api/frames/${encodeURIComponent(response.body.data.name)}/photo`
    );
  });

  test('rejects duplicate frame names on create', async () => {
    await createFrame();

    const response = await request(app).post('/api/frames').send(basePayload);

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  test('lists frames', async () => {
    const created = await createFrame();

    const response = await request(app).get('/api/frames');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: created.id,
          name: created.name,
          photoUrl: `/api/frames/${encodeURIComponent(created.name)}/photo`,
          hasConvertedPhoto: false
        })
      ])
    );
  });

  test('retrieves a single frame', async () => {
    const created = await createFrame();

    const response = await request(app).get(`/api/frames/${created.id}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: created.id,
      name: created.name,
      hasConvertedPhoto: false,
      photoUrl: `/api/frames/${encodeURIComponent(created.name)}/photo`
    });
  });

  test('updates a frame', async () => {
    const created = await createFrame();
    const updatePayload = {
      description: 'Updated description',
      colorMode: ScreenColorMode.BlackAndWhite
    };

    const response = await request(app)
      .put(`/api/frames/${created.id}`)
      .send(updatePayload);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      description: updatePayload.description,
      colorMode: updatePayload.colorMode,
      hasConvertedPhoto: false
    });
    expect(new Date(response.body.data.updatedAt).getTime()).toBeGreaterThan(
      new Date(response.body.data.createdAt).getTime()
    );
  });

  test('rejects duplicate frame names on update', async () => {
    const first = await createFrame();
    const second = await createFrame({ name: 'Kitchen Frame' });

    const response = await request(app)
      .put(`/api/frames/${second.id}`)
      .send({ name: first.name });

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  test('deletes a frame', async () => {
    const created = await createFrame();

    const deleteResponse = await request(app).delete(`/api/frames/${created.id}`);
    expect(deleteResponse.status).toBe(204);

    const fetchResponse = await request(app).get(`/api/frames/${created.id}`);
    expect(fetchResponse.status).toBe(404);
  });

  test('rejects invalid payloads', async () => {
    const response = await request(app).post('/api/frames').send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  test('returns 404 when frame has no photo', async () => {
    const created = await createFrame();
    const response = await request(app).get(`/api/frames/${created.id}/photo`);
    expect(response.status).toBe(404);
  });

  test('assigning a photo converts the asset for the frame', async () => {
    const photo = await uploadSamplePhoto();
    const frame = await createFrame();

    const assignResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ assignedPhotoId: photo.id });

    expect(assignResponse.status).toBe(200);
    expect(assignResponse.body.data.assignedPhotoId).toBe(photo.id);
    expect(assignResponse.body.data.hasConvertedPhoto).toBe(true);

    const expectedRelativePath = path.join('converted', `${frame.id}-${photo.id}.bmp`);
    expect(assignResponse.body.data.convertedPhotoPath).toBe(expectedRelativePath);

    const convertedAbsolutePath = path.join(paths.assetsDir, expectedRelativePath);
    const stats = await fs.stat(convertedAbsolutePath);
    expect(stats.isFile()).toBe(true);
  });

  test('updates crop settings when within photo bounds', async () => {
    const photo = await uploadSamplePhoto();
    const frame = await createFrame();

    const assignResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ assignedPhotoId: photo.id });
    expect(assignResponse.status).toBe(200);

    const cropResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ cropSettings: { x: 0, y: 0, width: 1, height: 1 } });

    expect(cropResponse.status).toBe(200);
    expect(cropResponse.body.data.cropSettings).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });

  test('rejects crop settings outside of photo bounds', async () => {
    const photo = await uploadSamplePhoto();
    const frame = await createFrame();

    const assignResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ assignedPhotoId: photo.id });
    expect(assignResponse.status).toBe(200);

    const cropResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ cropSettings: { x: 0, y: 0, width: 5, height: 5 } });

    expect(cropResponse.status).toBe(400);
    expect(cropResponse.body.error).toBeDefined();
  });

  test('serves converted photo when one has been generated', async () => {
    const photo = await uploadSamplePhoto();
    const frame = await createFrame();

    const assignResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ assignedPhotoId: photo.id });

    expect(assignResponse.status).toBe(200);
    expect(assignResponse.body.data.convertedPhotoPath).toBeTruthy();
    expect(assignResponse.body.data.hasConvertedPhoto).toBe(true);

    const photoResponse = await request(app).get(
      `/api/frames/${encodeURIComponent(frame.name)}/photo`
    );
    expect(photoResponse.status).toBe(200);
    expect(photoResponse.headers['content-type']).toBe('image/bmp');
    expect(photoResponse.body.length).toBeGreaterThan(0);
  });
});
