// os domínios saem de um só pedido, dividido entre montagem, mapa e fichas (os mesmos dados para todos)
export const dominiosP = fetch(new URL('../../data/dominios.json', import.meta.url)).then((r) => r.json());
