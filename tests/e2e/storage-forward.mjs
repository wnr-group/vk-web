import net from "node:net";

const target = { host: process.env.STORAGE_HOST ?? "host.docker.internal", port: 54321 };

net
  .createServer((client) => {
    const upstream = net.connect(target);
    client.pipe(upstream).pipe(client);
    const close = () => {
      client.destroy();
      upstream.destroy();
    };
    client.on("error", close);
    upstream.on("error", close);
  })
  .listen(54321, "127.0.0.1");
