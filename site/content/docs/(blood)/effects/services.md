---
title: Services
description: Describe something outside your program as a service, so a test can replace it.
---

A service is a named set of operations without their code. Functions that use it say so in `needs`.
Who does the work is decided somewhere else.

## Declaring one

```blood
struct MailError { reason: str }

service Mailer {
    fn send(to: str, subject: str) fails { MailError };
}

fn invite(email: str, team: str) needs { Mailer } fails { MailError } {
    Mailer.send(email, "Join $team on Acme")?
}
```

You call an operation through the service's name, `Mailer.send(...)`. There is no object to pass
around.

## Supplying one

A *layer* is an implementation. `provide` puts it in place for the code in its block, however deep
the calls go.

```blood cont
layer Mailer.Console: Mailer {
    fn send(to: str, subject: str) {
        dbg("$to: $subject")
        ()
    }
}

layer Mailer.Down: Mailer {
    fn send(to: str, subject: str) fails { MailError } {
        fail MailError { reason: "no connection" }
    }
}

test "passes the error on" {
    provide { Mailer.Down } {
        let result = try invite("ada@example.com", "Core")
        assert result is .Err(e) && e.reason == "no connection"
    }
}
```

A layer's operation may promise more than the service asks: `Mailer.Console` never fails, so it
leaves `fails` out.

The convention is to name a layer after its service: `Mailer.Live` for the real one,
`Mailer.Memory` for one that keeps everything in memory.

## A default for main

`default` names the layer that `main` gets by listing the service, as it does for the system's own.

```blood
service Greeter default Greeter.Plain {
    fn greet(name: str) -> str;
}

layer Greeter.Plain: Greeter {
    fn greet(name: str) -> str { "Hello, $name" }
}

pub fn main() needs { Greeter, std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out(Greeter.greet("Ada"))?
}
```

```text output
Hello, Ada
```

Tests do not use the default. A test that reaches a service must say which layer it wants, so
nothing sends real mail by accident.

## When to make a service

Make one for something that a test must control or that has more than one implementation: a payment
provider, a job queue, the current user. A database access layer is a good example.

Do not make one for plain computation. A function that only works on its arguments needs nothing
replaced.

An operation can have a body, which layers may then leave out:

```blood
service Log {
    fn write(level: str, text: str);
    fn info(text: str) { Log.write("info", text) }
}

layer Log.Quiet: Log {
    fn write(level: str, text: str) { }
}

test "info goes through write" {
    provide { Log.Quiet } { Log.info("started") }
}
```

Next: [layers](./layers.md) that keep state, need other services, or wrap each other.
