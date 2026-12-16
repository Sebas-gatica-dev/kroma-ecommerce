export function StoreBenefits({ reference = false }: { reference?: boolean }) {
  return (
    <section className="store-benefits" aria-label="Comprar en Kroma" data-figma-node="61:88">
      <div className="benefit"><img src="/design/delivery.svg" width="48" height="48" alt="" /><div><h2>Envíos a todo el país</h2><p>Realizamos envíos<br />por Correo Argentino</p></div></div>
      <div className="benefit"><img src="/design/payment.svg" width="48" height="48" alt="" /><div><h2>Pagá como quieras</h2><p>{reference ? <>Podés abonar en efectivo, transferencia,<br />cuotas con débito y crédito</> : <>Medios de pago y financiación<br />sujetos a disponibilidad.</>}</p></div></div>
      <div className="benefit"><img src="/design/made-to-order.svg" width="48" height="48" alt="" /><div><h2>Producimos a pedido</h2><p>Tu pedido se despacha entre<br />3 a 5 días hábiles.</p></div></div>
    </section>
  );
}
