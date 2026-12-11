module.exports = {
    apps: [
      {
        name: "facebook",
        script: "./app.js",
        instances: 4,
        exec_mode: "cluster",
        max_memory_restart: "300M", // Auto-restarts a worker if it exceeds 300 MB RAM
        watch: ["app.js"],
        ignore_watch: ["node_modules",  "db", "logs"],
        env: {
          NODE_ENV: "development"
        }
      }
    ]
  };
  