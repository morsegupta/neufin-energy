import type { IESProvider } from "./types";
import { DEFAULT_SCENARIO, MockIESProvider, type MockScenario } from "./mock-provider";

/**
 * Provider factory. Only the mock exists today.
 *
 * To add a live provider, Neufin needs (none of which this demo has):
 *  - approved IES / utility API documentation and credential schemas,
 *  - client credentials and a sandbox or test tenant,
 *  - the approved consent journey (e.g. DigiLocker-mediated) and legal wording,
 *  - permission from the utility to integrate.
 * A `LiveIESProvider` should implement the same IESProvider interface and keep
 * secrets server-side (route handlers + environment variables), never in the client.
 */
let instance: MockIESProvider | null = null;
let scenarioGetter: () => MockScenario = () => DEFAULT_SCENARIO;

export function setScenarioSource(getter: () => MockScenario) {
  scenarioGetter = getter;
}

export function getIESProvider(): IESProvider & { resetAttempts?: () => void } {
  const mode = process.env.NEXT_PUBLIC_IES_PROVIDER ?? "mock";
  if (mode !== "mock") {
    throw new Error(
      `IES provider "${mode}" is not configured. Only the mock provider is available until approved IES access exists.`,
    );
  }
  if (!instance) instance = new MockIESProvider(() => scenarioGetter(), 0);
  return instance;
}

export function resetIESProvider() {
  instance?.resetAttempts();
}
