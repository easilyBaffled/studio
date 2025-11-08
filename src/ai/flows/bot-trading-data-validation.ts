'use server';

/**
 * @fileOverview A data validation tool for analyzing and evaluating the decision-making parameters and strategies of trading bots.
 *
 * - analyzeBotTradingData - A function that handles the bot trading data analysis process.
 * - AnalyzeBotTradingDataInput - The input type for the analyzeBotTradingData function.
 * - AnalyzeBotTradingDataOutput - The return type for the analyzeBotTradingData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeBotTradingDataInputSchema = z.object({
  botsConfig: z.string().describe('JSON string containing the configuration for the trading bots (Pinky, Blinky, Inky, Clyde).'),
  ticksData: z.string().describe('JSON string containing the ticks data.'),
  playersData: z.string().describe('JSON string containing the players data.'),
  botName: z.string().describe('The name of the bot to analyze (Pinky, Blinky, Inky, or Clyde).'),
});
export type AnalyzeBotTradingDataInput = z.infer<typeof AnalyzeBotTradingDataInputSchema>;

const AnalyzeBotTradingDataOutputSchema = z.object({
  analysis: z.string().describe('The analysis of the bot trading data, including the bot strategy, parameters, and potential areas for improvement.'),
});
export type AnalyzeBotTradingDataOutput = z.infer<typeof AnalyzeBotTradingDataOutputSchema>;

export async function analyzeBotTradingData(input: AnalyzeBotTradingDataInput): Promise<AnalyzeBotTradingDataOutput> {
  return analyzeBotTradingDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeBotTradingDataPrompt',
  input: {schema: AnalyzeBotTradingDataInputSchema},
  output: {schema: AnalyzeBotTradingDataOutputSchema},
  prompt: `You are an expert financial analyst specializing in evaluating the performance of trading bots.

You will receive the configuration data for a set of trading bots, the ticks data representing market conditions, and player data.
Your task is to analyze the trading strategy and parameters of a specific bot and identify potential areas for improvement.

Here is the configuration data for the trading bots:
{{{botsConfig}}}

Here is the ticks data representing market conditions:
{{{ticksData}}}

Here is the player data:
{{{playersData}}}

You are to analyze the bot named: {{{botName}}}.

Provide a detailed analysis of the bot's trading strategy, parameters, and potential areas for improvement.
Consider factors such as aggression, maxPositionPct, lookback period (if applicable), and how the bot responds to market conditions.
Suggest specific adjustments to the bot's parameters or strategy that could improve its performance.
`,
});

const analyzeBotTradingDataFlow = ai.defineFlow(
  {
    name: 'analyzeBotTradingDataFlow',
    inputSchema: AnalyzeBotTradingDataInputSchema,
    outputSchema: AnalyzeBotTradingDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
