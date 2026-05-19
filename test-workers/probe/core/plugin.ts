/**
 * Plugin Registry & Definition Helpers
 *
 * Vite-inspired: plugins are plain objects with lifecycle hooks + SPI maps.
 * Capability matching dispatches scenarios to plugins.
 */

import type {
  ProbePlugin, PluginCoreApi, Driver, Inspector, Scorer, Seeder, Reporter,
} from './types';

/**
 * Define a plugin. Pass-through; exists only for IDE autocomplete + future hooks.
 */
export function definePlugin<Options = unknown>(
  plugin: ProbePlugin<Options>,
): ProbePlugin<Options> {
  if (!plugin.name) throw new Error('plugin.name is required');
  if (!Array.isArray(plugin.capabilities) || plugin.capabilities.length === 0) {
    throw new Error(`plugin '${plugin.name}' must declare at least one capability`);
  }
  return plugin;
}

// ============================================================================
// Registry (singleton per Probe process)
// ============================================================================

export class PluginRegistry {
  private plugins = new Map<string, ProbePlugin>();
  private scenarioDirs = new Set<string>();
  private services = new Map<string, unknown>();

  async register(plugins: ProbePlugin[]): Promise<void> {
    for (const plugin of plugins) {
      if (this.plugins.has(plugin.name)) {
        throw new Error(`plugin '${plugin.name}' already registered`);
      }
      this.plugins.set(plugin.name, plugin);
    }
    // Run onRegister hook only after all plugins are visible (lets one plugin reference another).
    const coreApi = this.coreApi();
    for (const plugin of plugins) {
      await plugin.onRegister?.(coreApi);
    }
  }

  list(): ProbePlugin[] {
    return [...this.plugins.values()];
  }

  get(name: string): ProbePlugin | undefined {
    return this.plugins.get(name);
  }

  /**
   * Find plugins that provide every capability in `required`. Empty `required` returns all.
   */
  findByCapability(required: string[]): ProbePlugin[] {
    if (!required || required.length === 0) return this.list();
    return this.list().filter((p) =>
      required.every((cap) => p.capabilities.includes(cap)),
    );
  }

  /**
   * Find plugins that own `capability` (any-match). Used for routing.
   */
  findOwningCapability(capability: string): ProbePlugin[] {
    return this.list().filter((p) => p.capabilities.includes(capability));
  }

  scenarioDirsList(): string[] {
    return [...this.scenarioDirs];
  }

  resolveDriver(ref: string): Driver { return this.resolve('drivers', ref) as Driver; }
  resolveInspector(ref: string): Inspector { return this.resolve('inspectors', ref) as Inspector; }
  resolveScorer(ref: string): Scorer { return this.resolve('scorers', ref) as Scorer; }
  resolveSeeder(ref: string): Seeder { return this.resolve('seeders', ref) as Seeder; }
  resolveReporter(ref: string): Reporter { return this.resolve('reporters', ref) as Reporter; }

  private resolve(kind: 'drivers' | 'inspectors' | 'scorers' | 'seeders' | 'reporters', ref: string): unknown {
    const [pluginName, name] = ref.includes('/') ? ref.split('/', 2) : [undefined, ref];
    const candidates = pluginName ? [this.plugins.get(pluginName)].filter(Boolean) as ProbePlugin[] : this.list();
    for (const plugin of candidates) {
      const map = (plugin as any)[kind] as Record<string, unknown> | undefined;
      const found = map?.[name];
      if (found) return found;
    }
    throw new Error(`${kind.slice(0, -1)} '${ref}' not found in any registered plugin`);
  }

  private coreApi(): PluginCoreApi {
    return {
      registerScenarioDir: (dir: string) => { this.scenarioDirs.add(dir); },
      service: async <T>(key: string, factory: () => Promise<T> | T): Promise<T> => {
        if (!this.services.has(key)) this.services.set(key, await factory());
        return this.services.get(key) as T;
      },
    };
  }
}

let _registry: PluginRegistry | null = null;

export function getRegistry(): PluginRegistry {
  if (!_registry) _registry = new PluginRegistry();
  return _registry;
}

export function resetRegistry(): void {
  _registry = null;
}
