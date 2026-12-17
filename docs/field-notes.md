# A morning on the headland

![Sunrise over a lighthouse on a rocky headland](coast.svg)

The first ferry leaves before sunrise. By the time it reaches the old jetty, the sky has turned the colour of an apricot and the fishing boats are coming in.

## The coastal path

From the jetty, follow the **blue trail markers** past the last row of wooden houses. The path curves around the bay, then climbs through a grove of casuarinas to the lighthouse.

> [!TIP]
> Take the upper path on the way out. The first bend gives you a clear view of both sides of the headland.

### Route notes

The walk is just over four kilometres each way. Allow an extra half hour for a stop at the tide pools.

| Landmark        | Distance | Time on foot |
| :-------------- | -------: | -----------: |
| Old jetty       |   0.0 km |        0 min |
| Casuarina grove |   1.2 km |       18 min |
| Lookout         |   2.8 km |       45 min |
| Lighthouse      |   4.1 km |       65 min |

### What to bring

- [x] A pocket notebook and a soft pencil
- [x] Binoculars and a cleaning cloth
- [ ] A flask of coffee for the walk back

## At the lighthouse

At the top, everything goes quiet for a moment. A pair of white-bellied sea eagles turns in a slow circle above the channel.[^eagle] Down below, a dark line moves across the water as the wind picks up.

> We spent the whole walk looking for the lighthouse. When we got there, we turned our backs to it and watched the sea.

### A little calculation

To estimate how far you can see on a clear day, use the observer's height in metres. The result is the approximate distance to the horizon in kilometres, ignoring atmospheric refraction.

```typescript
function horizon(heightMetres: number): string {
  const earthRadiusKm = 6371;
  const heightKm = heightMetres / 1000;
  const distance = Math.sqrt(heightKm * (2 * earthRadiusKm + heightKm));
  return `${distance.toFixed(1)} km`;
}

horizon(42); // "23.1 km"
```

At `42 m` above sea level, the horizon is a little over **23 kilometres** away. The farthest boat we could make out was a tiny triangle of white sail.

## Along the tide pools

On the way back, the receding water has uncovered a second, smaller landscape. Each pool is a miniature bay, with its own cliffs, forests and currents.

1. Sit still until the surface settles.
2. Look for the shells that move against the current.
3. Sketch the outline of the pool before filling in the details.

We counted nine hermit crabs in one pool. By the time I finished drawing it, four had changed places.

## The last ferry

Back at the jetty, we traded the last of our coffee for two slices of pineapple. The notebook went into the bag, still open to the [route notes](#route-notes) and a pencil sketch of the point.

---

[^eagle]: White-bellied sea eagles often glide with their wings held in a shallow V.
