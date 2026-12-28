---
title: Configuration
description: Load settings from defaults, a file, a .env file and environment variables into one typed struct.
icon: sliders
---

After this page your program can take its settings from a file and the environment, and name every wrong
setting at once.

```add
config
```

## Describe the settings

Derive `config.Config` on a struct. A field with a default is optional in the sources, and so is an
`Option`.

```blood title="settings.blood" deps=config
@derive(config.Config)
pub struct Settings {
    @config.Config(key: "server.host") host: str = "127.0.0.1",
    @config.Config(key: "server.port", env: "PORT") port: u16 = 8080,
    @config.Config(key: "api.token", env: "API_TOKEN") token: std.Redacted<str>,
    log_file: Option<str>,
}

/// Later sources win: the file, then `.env`, then the environment.
pub fn load_settings() -> Settings
    needs { std.sys.Fs, std.sys.Env } fails { config.Error }
{
    config.Loader.new()
        .with_toml_file("app.toml", true)
        .with_dotenv_file(".env", true)
        .with_env_keys(["PORT", "API_TOKEN"])
        .decode()?
}

test "later sources win" {
    provide { std.sys.MemFs, std.sim.SimEnvStore(), std.sim.SimSysEnv } {
        std.sys.write_text("app.toml", "[server]\nhost = \"0.0.0.0\"\nport = 9000\n")?
        std.sys.write_text(".env", "PORT=9001\nAPI_TOKEN=from-file\n")?
        std.sim.EnvCtrl.set("API_TOKEN", "from-env")
        let settings = load_settings()?
        assert settings.host == "0.0.0.0" && settings.port == 9001
        assert settings.token.eq_str("from-env")
        assert settings.log_file is .None
    }
}
```

The `true` after a file name means the file may be missing.

`key` is the setting's name in the files, with a dot for each TOML table. `env` is a second name, looked
up first. Without either, the field's own name is the key.

:::note[Environment variables are opt-in]
`env` does not read the environment by itself. Name the variables in `with_env_keys`, or use
`with_env_prefixed("APP_", ["PORT"])` to read `APP_PORT` as `PORT`.
:::

The test never touches your real files or environment. `MemFs` is a file system in memory, and
`std.sim.SimSysEnv` an environment that starts empty and that `EnvCtrl.set` fills.

## Report what is wrong

A failed load is a `config.Error` with a list of issues, one for each bad setting. An issue has the
`key`, a `message` that never repeats the value, and an `origin` that names the file and line or the
variable it came from:

```blood title="report.blood" deps=config
@derive(config.Config)
pub struct Listen { host: str, port: u16 }

/// The settings in `text`, or one line for each thing that is wrong.
pub fn read_listen(text: str) -> Result<Listen, Vec<str>> {
    let loader = config.Loader.new().with_toml_str(text, "app.toml")
    try { .Ok(loader.decode<Listen>()?) } catch {
        err => .Err(["${issue.key}: ${issue.message}" for issue in err.issues])
    }
}

test "every issue is reported" {
    let result = read_listen("port = \"many\"")
    let .Err(messages) = result else { assert false; return }
    assert messages[0] == "host: required configuration key"
    assert messages[1] == "port: expected u16, got <REDACTED>"
}
```

## Keep secrets out of logs

Give a secret the type `std.Redacted<str>`, as `token` above. It prints as a placeholder, so a
log line that shows the whole struct stays safe. Call `.expose()` where you need the text.
