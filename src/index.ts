import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

const WeatherQuerySchema = z.object({
  city: z.string(),
});

const server = new Server(
  {
    name: "weather-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// list all available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get-weather",
        description: "Fetches current weather information for a given city",
        inputSchema: {
          type: "object",
          properties: {
            city: {
              type: "string",
              description: "The name of the city to get weather for (e.g., Istanbul)",
            },
          },
          required: ["city"],
        },
      },
    ],
  };
});

// tool body
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "get-weather") {
      const { city } = WeatherQuerySchema.parse(args);
      const reqUrl = `${process.env.WEATHER_API_BASE_URL}?key=${process.env.WEATHER_API_KEY}&q=${city}&aqi=no`;

      const data = await fetch(reqUrl);

      if (!data.ok) {
        return {
          content: [
            {
              type: "text",
              text: "An error occurred while fetching weather data.",
            },
          ],
        };
      }

      const jsonData = (await data.json()) as any;

      return {
        content: [
          {
            type: "text",
            text: `Current temperature in ${city}: ${jsonData.current.temp_c}°C`,
          },
        ],
      };
    } else {
      return {
        content: [
          {
            type: "text",
            text: "Unknown tool requested.",
          },
        ],
      };
    }
  } catch (error) {
    const err = error as any;

    throw new Error(err.message);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);