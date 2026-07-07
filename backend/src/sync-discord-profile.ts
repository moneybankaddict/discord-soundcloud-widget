import {
  buildDiscordProfileClient,
  DiscordProfileSyncWorker
} from "./discord/profile-sync.js";
import {
  loadConfig,
  loadDiscordProfileSyncConfig,
  loadEnvFiles
} from "./config.js";
import { SoundCloudProfileService } from "./soundcloud/profile-service.js";

loadEnvFiles();

const appConfig = loadConfig();
const discordConfig = loadDiscordProfileSyncConfig();

if (!discordConfig.enabled) {
  console.info("Discord profile sync is disabled. Set DISCORD_PROFILE_SYNC_ENABLED=true to run it.");
  process.exit(0);
}

const profileService = new SoundCloudProfileService(appConfig);
const discordClient = buildDiscordProfileClient(discordConfig);
const worker = new DiscordProfileSyncWorker({
  profileService,
  discordClient,
  intervalSeconds: discordConfig.intervalSeconds,
  iconUrls: discordConfig.iconUrls
});

const shutdown = (): void => {
  worker.stop();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

worker.start();
