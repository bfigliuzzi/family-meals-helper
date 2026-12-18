import { ScrollArea, Stack, Text, Title } from "@mantine/core";
import { printable } from "core";
import type { Exchange } from "core";
import { TEXTS } from "./texts.ts";

// Du plus récent au plus ancien : le dernier échange est toujours en haut, sans défilement automatique.
export function ExchangeList({ exchanges }: { exchanges: readonly Exchange[] }) {
  if (exchanges.length === 0) return null;
  return (
    <Stack gap="xs">
      <Title order={4}>{TEXTS.exchanges}</Title>
      <Text size="sm" c="dimmed">
        {TEXTS.exchangesOrder}
      </Text>
      <ScrollArea.Autosize mah={420}>
        <ul className="fmh-exchanges">
          {exchanges
            .map((exchange, index) => ({ exchange, index }))
            .reverse()
            .map(({ exchange, index }) => {
              const note = printable(exchange.note).trim();
              return (
                <li key={index} className="fmh-exchange">
                  <span className="fmh-who">{TEXTS.you}</span>
                  <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                    {exchange.message}
                  </Text>
                  <span className="fmh-who">{TEXTS.claude}</span>
                  <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                    {note === "" ? (index === 0 ? TEXTS.firstNote : TEXTS.nextNote) : note}
                  </Text>
                </li>
              );
            })}
        </ul>
      </ScrollArea.Autosize>
    </Stack>
  );
}
