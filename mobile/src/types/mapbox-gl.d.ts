declare module "mapbox-gl" {
  export interface Map {
    remove(): void;
    on(event: string, handler: (e: unknown) => void): void;
    flyTo(options: { center: [number, number]; zoom: number }): void;
  }
  const mapboxgl: {
    accessToken: string;
    Map: new (options: {
      container: HTMLElement;
      style: string;
      center: [number, number];
      zoom: number;
    }) => Map;
  };
  export default mapboxgl;
}