import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import request from 'supertest';
import type { Express } from 'express';
import type { PathsConfig } from '../config';
import { ScreenColorMode } from '../types/domain';

let app: Express;
let tempRoot: string;
let paths: PathsConfig;
let ensureStorage: () => void;
let sampleImagePath: string;

const framePayload = {
  name: 'Kitchen Frame',
  description: 'Test frame',
  resolution: { width: 400, height: 300 },
  colorMode: ScreenColorMode.BlackAndWhite
};

describe('Photos API', () => {
  beforeAll(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'photos-api-'));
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

    ({ ensureStorage } = await import('../bootstrap/ensureStorage'));
    ensureStorage();

    const appModule = await import('../app');
    const createApp = appModule.createApp ?? appModule.default;
    if (!createApp) {
      throw new Error('createApp factory not found');
    }
    app = createApp();
  });

  afterEach(async () => {
    await fs.writeFile(paths.photosFile, '[]\n', 'utf-8');
    await fs.writeFile(paths.framesFile, '[]\n', 'utf-8');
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

  async function uploadPhoto() {
    const response = await request(app).post('/api/photos').attach('file', sampleImagePath);
    expect(response.status).toBe(201);
    return response.body.data;
  }

  async function createFrame() {
    const response = await request(app).post('/api/frames').send(framePayload);
    expect(response.status).toBe(201);
    return response.body.data;
  }

  test('uploads a photo and stores metadata', async () => {
    const photo = await uploadPhoto();

    expect(photo).toMatchObject({
      originalFilename: 'sample.png',
      mimeType: 'image/png',
      downloadUrl: `/api/photos/${photo.id}/original`
    });
    expect(photo.id).toBeDefined();
    expect(photo.size).toBeGreaterThan(0);
    expect(photo.width).toBe(1);
    expect(photo.height).toBe(1);
  });

  test('lists uploaded photos', async () => {
    const photo = await uploadPhoto();

    const response = await request(app).get('/api/photos');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: photo.id, originalFilename: 'sample.png' })
      ])
    );
  });

  test('downloads the original photo', async () => {
    const photo = await uploadPhoto();

    const response = await request(app).get(`/api/photos/${photo.id}/original`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('image/png');
    expect(response.body.length).toBeGreaterThan(0);
  });

  test('deletes a photo and detaches it from frames', async () => {
    const photo = await uploadPhoto();
    const frame = await createFrame();

    const assignResponse = await request(app)
      .put(`/api/frames/${frame.id}`)
      .send({ assignedPhotoId: photo.id });
    expect(assignResponse.status).toBe(200);

    const deleteResponse = await request(app).delete(`/api/photos/${photo.id}`);
    expect(deleteResponse.status).toBe(204);

    const frameResponse = await request(app).get(`/api/frames/${frame.id}`);
    expect(frameResponse.status).toBe(200);
    expect(frameResponse.body.data.assignedPhotoId).toBeNull();
    expect(frameResponse.body.data.hasConvertedPhoto).toBe(false);
  });
});
