"use client";

import { useEffect, useState } from "react";
import type { PatientSummary } from "@/lib/types";

export default function DoctorDashboard() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/users/patients", { credentials: "include" })
      .then((res) => res.json())
      .then(setPatients)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading patients...</p>;

  return (
    <section>
      <h2>Your patients</h2>
      {patients.length === 0 ? (
        <p>No patients assigned to you yet.</p>
      ) : (
        <ul>
          {patients.map((p) => (
            <li key={p._id}>
              {p.name} — {p.email}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
