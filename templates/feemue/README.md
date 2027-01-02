# Feemue

A portfolio marketplace template for freelancers: a selling page in three languages, editorial pages, an explore gallery, artist profiles, and a Studio with quotes, orders and an inbox. Everything runs in the browser with sample data. No message is sent and no money moves.

## Credit

The layout and page structure are modelled on [Fastwork](https://fastwork.co). This is an unofficial template. It is not made by, endorsed by or connected to Fastwork, and it contains none of their pictures, logos or user profiles. The name, drawings, people and prices here are our own.

Fonts are under the SIL Open Font License (see the OFL files in `public/assets/fonts`). Icons: Lucide.

## Run it

```
pnpm install
pnpm dev
```

`pnpm build` writes the static site to `out`. `pnpm test` checks the routes and the page text. `pnpm test:export` checks every link and picture in `out`. Set `TEMPLATE_BASE=/folder` when you serve it from a folder.

Before you launch, replace the sample people, prices and fee with your own.
