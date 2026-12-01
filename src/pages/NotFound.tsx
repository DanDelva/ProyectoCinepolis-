import { EmptyState } from '../components/ui/Misc';
import { ButtonLink } from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="container-page py-16">
      <EmptyState icon="film" title="No encontramos esta página" message="Puede que el enlace esté incompleto o que la página ya no exista.">
        <ButtonLink to="/">Ir al inicio</ButtonLink>
        <ButtonLink to="/cartelera" variant="secondary">Ver cartelera</ButtonLink>
      </EmptyState>
    </div>
  );
}
