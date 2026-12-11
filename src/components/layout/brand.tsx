export function Brand({href = '#top'}: {href?: string}) {
  return <a className="brand" href={href}>the cozy <span>pack.</span></a>;
}
