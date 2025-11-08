"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyzeBotTradingData } from "@/ai/flows/bot-trading-data-validation";
import type { BotsData } from "@/lib/types";
import { Cpu, Loader2 } from "lucide-react";
import { ScrollArea } from "../ui/scroll-area";
import { useToast } from "@/hooks/use-toast";

interface BotAnalysisDialogProps {
  bots: BotsData;
  gameDataString: string;
}

export default function BotAnalysisDialog({ bots, gameDataString }: BotAnalysisDialogProps) {
  const [selectedBot, setSelectedBot] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const gameData = JSON.parse(gameDataString);

  const handleAnalyze = async () => {
    if (!selectedBot) return;

    setIsLoading(true);
    setAnalysis(null);

    try {
      const result = await analyzeBotTradingData({
        botName: selectedBot,
        botsConfig: JSON.stringify(gameData.bots),
        ticksData: JSON.stringify(gameData.ticks),
        playersData: JSON.stringify(gameData.players),
      });
      setAnalysis(result.analysis);
    } catch (error) {
      console.error("Error analyzing bot data:", error);
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "Could not get analysis from the AI model. Please try again.",
      })
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
        setAnalysis(null);
        setSelectedBot(null);
        setIsLoading(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Cpu className="mr-2 h-4 w-4" /> Analyze Bots
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-headline">Bot Strategy Analysis</DialogTitle>
          <DialogDescription>
            Use AI to get an expert analysis of a bot's trading strategy, parameters, and potential areas for improvement.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="flex items-center gap-4">
            <Select onValueChange={setSelectedBot} disabled={isLoading}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a bot to analyze" />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(bots).map((botName) => (
                  <SelectItem key={botName} value={botName}>
                    {botName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleAnalyze} disabled={!selectedBot || isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Analyze
            </Button>
          </div>
          {isLoading && (
            <div className="flex justify-center items-center h-40 rounded-lg border border-dashed">
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p>AI is analyzing...</p>
                </div>
            </div>
          )}
          {analysis && (
            <ScrollArea className="h-60 rounded-md border p-4">
                <p className="text-sm whitespace-pre-wrap">{analysis}</p>
            </ScrollArea>
          )}
        </div>
        <DialogFooter>
            <Button variant="outline" onClick={() => handleOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
