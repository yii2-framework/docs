---
title: "Compare PHP frameworks and HTTP runtimes"
description: "Run a signed-in orders page on five PHP server configurations and check how latency, memory, and errors change with load."
---

A page can still return a correct result after a visitor has given up waiting. Use the
[HTTP benchmark suite](https://github.com/yii2-extensions/benchmark) to check how many requests finish on time, how long
the slowest requests take, and how much CPU and memory the application needs.

Start with the _full production_ page. Each visitor signs in before the measurement. Each page request restores that
visitor from the database, checks access, updates a file session, and joins 20 orders to their customers. A native
template and layout escape the names, total the amounts, and render pagination and a CSRF-protected form.

## Choose a comparison

| Question                                        | Keep fixed                                         | Change                        |
| ----------------------------------------------- | -------------------------------------------------- | ----------------------------- |
| Does a worker help this application?            | Framework, mode, worker count, and arrival rate    | HTTP runtime                  |
| What does the debugger cost?                    | Framework, runtime, worker count, and arrival rate | Full production or debug      |
| How much work does a framework do at this load? | Runtime, mode, worker count, and arrival rate      | Application                   |
| Where do requests start queuing?                | Application, mode, runtime, and worker count       | Scheduled requests per second |

The suite includes **Yii2 2.0.56**, **Yii2 22.0 (dev)**, Yii3, Laravel, Symfony, CakePHP, and Spiral. The result ID
`yii20` refers to the stable tag. The ID `yii22` refers to the 22.0 development branch at
[`98fc4c62c91187a2f25eafea3f99a311840ad612`](https://github.com/yiisoft/yii2-framework/commit/98fc4c62c91187a2f25eafea3f99a311840ad612).
The lockfiles pin each framework, adapter, and debugger. A future release may behave differently.

The _minimal_ route dispatches a controller and returns a small JSON object. It omits the store and its database. Use it
to investigate dispatch overhead. The _debug_ route runs the full page with the framework's development settings and
native collectors. It includes collecting, storing, and injecting the toolbar. The verifier fetches the toolbar
resources separately. Each debugger collects different information.

## Run one case

Use a quiet Linux machine with at least six physical cores, Docker with cgroup v2, and PHP 8.5 or later on the host. The
containers use PHP 8.5.14. From the root of the benchmark checkout, run the following commands.

```bash
bin/bench install yii22
bin/bench inventory
bin/bench versions yii22
bin/bench verify yii22 nginx full 2
bin/bench run local smoke
```

The verification command starts a disposable application and checks real HTTP responses, including consecutive requests
from two accounts. It also reads back committed writes and counts the SQL statements. A profile check requires fresh
request data and the expected two queries. Verification runs outside the timed application.

The smoke run starts the full Yii2 22.0 (dev) application behind nginx with two PHP-FPM children. It writes a short
check of the load generator and the application under `runtime/runs/local/pgsql/smoke/`. The run ID identifies
checkpoints. Reuse it to continue the same run. Choose another ID after changing code or configuration.

## Compare databases

Start with PostgreSQL, the default. Run the same application and server against MariaDB and file-backed SQLite. You can
check the three engine configurations without changing a global database or installing a local web server.

```bash
bin/bench verify yii22 nginx full 2
BENCH_DB=mariadb bin/bench verify yii22 nginx full 2
BENCH_DB=sqlite bin/bench verify yii22 nginx full 2
```

All three use 256 synthetic accounts and 204,800 orders. Compare application and runtime results within one engine. The
two server databases run on a separate CPU with an in-memory filesystem. SQLite uses a local file in WAL mode and shares
the application CPU budget. The
[database guide](https://github.com/yii2-extensions/benchmark/blob/main/docs/configuration.md) explains the indexes and
the commit settings. The minimal baseline needs no database.

## Check a persistent worker

The nginx and Apache configurations use PHP-FPM. FrankenPHP can run a fresh PHP request or keep a worker alive.
RoadRunner runs a pool of PHP workers. The Yii2 22.0 (dev) workers use the released
[PSR Bridge](extensions/psr-bridge/index.md) and the [RoadRunner](extensions/road-runner/index.md) or
[FrankenPHP](extensions/franken-php/index.md) adapter.

```bash
bin/bench verify yii22 rr full 1
bin/bench verify yii22 worker debug 2
```

With one worker, the verifier checks that alternating users see only their own orders and visit counts on repeated
requests. With two workers, an overlap test also checks that both executors can serve requests. In debug mode the
[Yii2 22.0 (dev) debugger](extensions/debug/index.md) must save a separate profile for each page.

For a longer check, run `bin/bench endurance local yii22 full rr`. It alternates eight sessions, verifies every page and
records memory before and after worker recycling. Compare RSS and proportional memory with the PHP heap. A new worker
can reduce memory by releasing a warmed cache. One rising line is insufficient to establish a leak.

## Read the reference run

The 23 December 2026 snapshot includes **part of the first block** of two-executor PostgreSQL measurements. It reached
49 of 372 planned deployments with 120 primary windows and 6 same-code controls. The
[results tables](https://github.com/yii2-extensions/benchmark/blob/main/docs/results.md) show individual observations.
The comparison is incomplete. Use the
[recorded inputs](https://github.com/yii2-extensions/benchmark/blob/main/results/omarchy-20261223-partial/inputs.json)
for all image digests, application commits, PHP extensions, and per-CPU policies.

| Resource           | Configuration                                                                                                                                                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CPU                | AMD Ryzen 5 5600X, 6 cores and 12 logical CPUs. SMT on, boost off. The recorded frequency policies span 1.738–3.701 GHz and use both powersave and performance.                                                                                                             |
| Memory and storage | 15.53 GiB of RAM, 47.53 GiB of swap, and a 1 TB NVMe device with Btrfs over LUKS.                                                                                                                                                                                           |
| Platform           | Omarchy, Linux 7.3.10-5-omarchy, Docker 29.10.2, systemd cgroup v2, and overlayfs.                                                                                                                                                                                          |
| Application        | PHP 8.5.14 with OPcache on, timestamp checks, JIT, and file cache off. nginx 1.30.9 and Apache 2.4.72 use PHP-FPM. RoadRunner 3.5.0 and FPM run NTS. FrankenPHP 1.14.2 with Caddy 2.11.9 runs ZTS.                                                                          |
| Budget             | Application and proxy on CPUs 2–3 with 1,536 MiB combined. A server database uses CPU 1 and 768 MiB. Each service has a 384-task limit, no additional swap, and no periodic CPU quota. The observer uses CPU 0. The two PHP 8.6.0 clients with libcurl 8.24.0 use CPUs 4–5. |
| Engines            | PostgreSQL 18.7 and MariaDB 12.3.4 each use a 512 MiB tmpfs. SQLite 3.46.1 uses one on-disk file with WAL, FULL synchronization, and a 5-second busy timeout.                                                                                                               |

The driver warmed 96 independent sessions at 16 requests/s for six seconds. It scheduled page visits at 19, 48, and 120
requests/s. Each production window lasted 30 seconds, offering 570, 1,440, or 3,600 visits. A debug window lasted 12
seconds, offering 228, 576, or 1,440 visits. Production and debug each have six planned repeat blocks. A different order
in each block helps separate load effects from warmup and worker turnover.

To verify the local snapshot and start a separate reproduction from a prepared checkout, use the following commands. The
first command reads files only. The remaining commands start fresh deployments and need a quiet machine.

```bash
bin/bench audit results/omarchy-20261223-partial
bin/bench check reproduction
bin/bench calibrate reproduction
bin/bench run reproduction pilot
bin/bench design reproduction
```

Review any pilot failure and confirm the common levels before `bin/bench run reproduction pages`. Keep every failed or
noisy attempt. The [reproduction guide](https://github.com/yii2-extensions/benchmark/blob/main/docs/examples.md) covers
the other engines, baseline, and diagnostics.

## Correctness failures, incompatibilities and limitations

A successful status is only one check. A page also needs the right user, visit, escaped rows, response headers, and
database effects. The client checks the toolbar and token on every debug page. After the window it also checks a stored
profile from each active client process. That sample cannot establish that every capture was correct.

Both **Yii2 2.0.56** and **Yii2 22.0 (dev)** passed their functional checks, as did Laravel and Symfony. In the
RoadRunner production pilot for Yii2 22.0 (dev), background activity invalidated both initial observations. The pilot
therefore supplies no capacity estimate for that case. The first fixed-rate production deployment on RoadRunner also
lost both warmups to background activity.

CakePHP's DebugKit retained earlier queries in persistent workers. Its three classic debug deployments reached the
client limit during the first fixed-rate block and failed session verification. Yii3 produced a MariaDB parameter error
on an ORM detail request with native prepares. The common MariaDB configuration uses emulated prepares for all
applications. In the PostgreSQL pilot, two Yii3 debug worker configurations returned the page but failed stored-profile
verification. Spiral has no matching native toolbar or verified persistent FrankenPHP adapter in this setup.

See the [case-by-case evidence and commands](https://github.com/yii2-extensions/benchmark/blob/main/docs/limitations.md)
for the pinned versions, affected combinations, and open questions. The first fixed-rate block is partial. Use the
original observation counts when reading any chart.

## Read a load curve

1. Compare rows with the same offered load. The client schedules arrivals at fixed times even if previous requests are
   still running. A missed arrival stays in the denominator.
2. Compare successful completions with the schedule. A request that finishes after the measurement window can produce a
   valid page while contributing nothing to that window's delivered rate.
3. Check p50 for the typical wait and p95 and p99 for the tail. These intervals start at the scheduled arrival and
   include queueing. Read them alongside timeouts and errors, since failed requests supply no successful latency.
4. Check the cost per correct response. CPU time includes the application, proxy, and database. Adding resident memory
   across processes counts shared pages more than once. Proportional set size apportions them.
5. Check the repeated measurements. A difference that fits inside ordinary run-to-run variation is inconclusive.

For a deployment decision, repeat the full workload at your expected traffic and with your worker budget. The
[Docker environment guide](development-tools/docker/index.md) covers the images. To try a different server in a starter
application, [change its runtime layer](change-application.md#change-the-web-server). See
[performance tuning](guide/tutorial-performance-tuning.md) for application-level changes.
