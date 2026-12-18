-- One row per UTC day, file, country and kind of visitor. Totals only: nothing here is about one person.
CREATE TABLE IF NOT EXISTS downloads (
  day       TEXT    NOT NULL,            -- 2026-12-18
  file      TEXT    NOT NULL,            -- Example-1.2.0.dmg
  country   TEXT    NOT NULL,            -- CH, or XX when Cloudflare does not know
  via       TEXT    NOT NULL,            -- web | app | bot
  started   INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, file, country, via)
);
