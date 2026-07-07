import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";
import { ConfigError, type AppConfig, loadConfig } from "./config.js";
import { SoundCloudApiError } from "./soundcloud/client.js";
import {
  type ProfileService,
  SoundCloudProfileService
} from "./soundcloud/profile-service.js";

interface BuildAppOptions {
  readonly config?: AppConfig;
  readonly profileService?: ProfileService;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig();
  const profileService = options.profileService ?? new SoundCloudProfileService(config);
  const app = Fastify({
    logger: config.nodeEnv !== "test"
  });

  await app.register(cors, {
    origin: config.frontendOrigin === "*" ? true : config.frontendOrigin
  });

  app.get("/health", async () => ({
    ok: true
  }));

  app.get("/api/soundcloud/profile", async (_request, reply) => {
    try {
      return await profileService.getProfile();
    } catch (error) {
      if (error instanceof SoundCloudApiError) {
        return reply.status(error.statusCode).send({
          error: "soundcloud_error",
          message: "SoundCloud is unavailable right now."
        });
      }

      app.log.error(error);
      return reply.status(500).send({
        error: "internal_error",
        message: "The SoundCloud profile could not be loaded."
      });
    }
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ConfigError) {
      return reply.status(500).send({
        error: "config_error",
        message: error.message
      });
    }

    app.log.error(error);
    return reply.status(500).send({
      error: "internal_error",
      message: "Unexpected server error."
    });
  });

  return app;
}
