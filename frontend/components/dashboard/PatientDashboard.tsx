import type { CurrentUser } from "@/lib/types";

export default function PatientDashboard({ user }: { user: CurrentUser }) {
  return (
    <section>
      <h2>Your profile</h2>
      <p>Email: {user.email}</p>
      {user.dateOfBirth && <p>Date of birth: {user.dateOfBirth}</p>}
      <h3>Your doctor</h3>
      {user.assignedDoctor ? (
        <p>
          {user.assignedDoctor.name}
          {user.assignedDoctor.specialization ? ` (${user.assignedDoctor.specialization})` : ""} —{" "}
          {user.assignedDoctor.email}
        </p>
      ) : (
        <p>No doctor assigned yet.</p>
      )}
    </section>
  );
}
