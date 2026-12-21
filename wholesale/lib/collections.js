export const jewellery='Elegant Jewellery'
export const arrivals='New Arrivals'
export const categories=items=>[...new Set([jewellery,...items.map(p=>p.category)])]
export const collections=items=>[...(items.some(p=>p.isNew)?[arrivals]:[]),...categories(items)]
