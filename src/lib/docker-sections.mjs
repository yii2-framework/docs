import { pageUrl } from "../../plugins/markdown-links.mjs";
import tools from "../../tools.json" with { type: "json" };

const root = "development-tools/docker";
const docker = tools.find((tool) => tool.name === "docker");
const upgrade = `${docker.repo}/blob/${docker.ref}/UPGRADE.md`;

// Before the Docker v3 split, identical fragments meant different things on
// the overview, configuration and examples pages. Keep each old page scoped.
const moved = new Map([
  [root, {
    tags: ["tags/#tags", "Image tags"],
    "verify-an-image": ["tags/#verify-an-image", "Verify an image"],
    "image-labels": ["tags/#image-labels", "Image labels"],
    "php-fpm-behind-nginx": ["fpm/#php-fpm-behind-nginx", "PHP-FPM behind nginx"],
    roadrunner: ["road-runner/#quick-start", "RoadRunner quick start"],
    frankenphp: ["frankenphp/#quick-start", "FrankenPHP quick start"],
    "console-commands-and-queue-workers": ["cli/", "Console commands and queue workers"],
    variants: ["php/#variants", "PHP variants"],
    "users-and-privileges": ["users/", "Users and privileges"],
    "health-checks": ["stopping/#health-checks", "Health checks"],
    stopping: ["stopping/#stopping", "Stopping containers"],
    "extending-the-image": ["extensions/", "Extensions and derived images"],
    "optional-extensions": ["extensions/#optional-extensions", "Optional extensions"],
    "upgrading-from-v2": [upgrade + "#upgrading-from-v2", "Upgrading from v2 on GitHub"],
    "upgrading-from-v1": [upgrade + "#upgrading-from-v1", "Upgrading from v1 on GitHub"],
    development: ["testing/#build-the-images", "Build the images"],
  }],
  [root + "/configuration", {
    "users-and-privileges": ["users/", "Users and privileges"],
    "apache-and-https": ["apache/#apache-and-https", "Apache and HTTPS"],
    "mpm-event": ["apache/#mpm-event", "MPM event"],
    "health-endpoints": ["apache/#health-endpoints", "Apache health endpoints"],
    "php-fpm-health-check": ["fpm/#php-fpm-health-check", "PHP-FPM health check"],
    roadrunner: ["road-runner/#variables", "RoadRunner settings"],
    frankenphp: ["frankenphp/#variables", "FrankenPHP settings"],
    stopping: ["stopping/#stopping", "Stopping containers"],
    apache: ["stopping/#apache", "Stopping Apache"],
    fpm: ["stopping/#fpm", "Stopping PHP-FPM"],
    cli: ["stopping/#cli", "Stopping CLI containers"],
    "road-runner": ["stopping/#road-runner", "Stopping RoadRunner"],
    "frankenphp-1": ["stopping/#frankenphp", "Stopping FrankenPHP"],
    "php-fpm-status": ["fpm/#php-fpm-status", "PHP-FPM status"],
    php: ["php/#php-settings", "PHP settings"],
    "php-fpm-pool": ["fpm/#php-fpm-pool", "PHP-FPM pool"],
    xdebug: ["php/#xdebug", "Xdebug"],
  }],
  [root + "/examples", {
    "php-fpm-behind-a-web-server": ["fpm/#php-fpm-behind-nginx", "PHP-FPM behind nginx"],
    roadrunner: ["road-runner/#check-a-running-container", "Check a RoadRunner container"],
    frankenphp: ["frankenphp/#check-a-running-container", "Check a FrankenPHP container"],
  }],
  [root + "/testing", {
    "what-each-test-checks": ["testing/#test-files", "Test files"],
    // v2.10.0 described a test helper that was removed before the page split.
    "known-failures": [
      `${docker.repo}/blob/v2.10.0/docs/testing.md#known-failures`,
      "Known failures in Docker Images v2.10.0 on GitHub",
    ],
  }],
]);

/** Return ordinary links so bookmarked sections still work without JavaScript. */
export function movedDockerSections(id, base) {
  const sections = moved.get(id);
  if (!sections) return [];
  return Object.entries(sections).map(([fragment, [target, label]]) => ({
    fragment,
    label,
    href: target.startsWith("https://") ? target : pageUrl(root, base) + target,
  }));
}

// The test descriptions became table rows on the same page. Keep the exact
// original fragment on the row, independent of its order or current wording.
export const dockerTestSections = new Map([
  ["serving.bats", "servingbats-serving-the-application-over-http-and-https"],
  ["health.bats", "healthbats-health-checks"],
  ["users.bats", "usersbats-users-privileges-and-file-ownership"],
  ["startup.bats", "startupbats-startup-preparation"],
  ["application.bats", "applicationbats-the-application-directory"],
  ["php.bats", "phpbats-php-and-the-tools-of-each-variant"],
  ["responses.bats", "responsesbats-responses-pass-through-as-the-application-sends-them"],
  ["logs-and-stop.bats", "logs-and-stopbats-logs-and-stopping"],
  ["extending.bats", "extendingbats-extending-the-image"],
  ["hooks.bats", "hooksbats-startup-hooks-of-derived-images"],
  ["labels.bats", "labelsbats-image-labels"],
  ["fpm.bats", "fpmbats-the-fpm-flavor-behind-a-web-server"],
  ["cli.bats", "clibats-the-cli-flavor-and-its-commands"],
  ["road-runner.bats", "road-runnerbats-the-road-runner-flavor-and-its-roadrunner-worker"],
  ["frankenphp.bats", "frankenphpbats-the-frankenphp-flavor-in-its-classic-and-worker-modes"],
]);

// Bookmarks have no inbound links in the current site. Check their IDs in the
// built HTML as well as the destinations of the visible fallback links.
export function dockerBookmarkIds(id) {
  const fragments = Object.keys(moved.get(id) ?? {});
  if (id === root + "/testing") fragments.push(...dockerTestSections.values());
  return fragments;
}
