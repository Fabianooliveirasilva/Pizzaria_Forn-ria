export type OrderStatus = "RECEIVED" | "PREPARING" | "IN_OVEN" | "OUT_FOR_DELIVERY" | "READY_FOR_PICKUP" | "DELIVERED" | "CANCELED";
type Fulfillment = "DELIVERY" | "PICKUP";

export function orderSteps(fulfillment: Fulfillment): Array<[OrderStatus, string]> {
  const delivery = fulfillment === "DELIVERY";
  return [
    ["RECEIVED", "Recebido"],
    ["PREPARING", "Em preparo"],
    ["IN_OVEN", "No forno"],
    delivery ? ["OUT_FOR_DELIVERY", "Saiu para entrega"] : ["READY_FOR_PICKUP", "Pronto para retirada"],
    ["DELIVERED", delivery ? "Entregue" : "Retirado"],
  ];
}

export const statusLabel = (status: OrderStatus, fulfillment: Fulfillment): string =>
  status === "CANCELED" ? "Cancelado" : (orderSteps(fulfillment).find(([s]) => s === status)?.[1] ?? status);

export function nextStatus(status: OrderStatus, fulfillment: Fulfillment): OrderStatus | null {
  const steps = orderSteps(fulfillment).map(([s]) => s);
  const index = steps.indexOf(status);
  return index < 0 ? null : (steps[index + 1] ?? null);
}

/** Uma etapa por vez; cancelar só enquanto a pizza não foi ao forno. */
export function canTransition(from: OrderStatus, to: OrderStatus, fulfillment: Fulfillment): boolean {
  if (to === "CANCELED") return from === "RECEIVED" || from === "PREPARING";
  return nextStatus(from, fulfillment) === to;
}
