import { redirect } from 'next/navigation';

export default function DoctorVisitModePage({ params }: { params: { id: string } }) {
  redirect('/workspace/patients/' + encodeURIComponent(params.id) + '/visit');
}
