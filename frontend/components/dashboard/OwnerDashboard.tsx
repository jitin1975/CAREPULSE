"use client";

import { useEffect, useState } from "react";
import type { DoctorSummary, PatientSummary } from "@/lib/types";

export default function OwnerDashboard() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [doctors, setDoctors] = useState<DoctorSummary[]>([]);
  const [loading, setLoading] = useState(true);

  function loadData() {
    Promise.all([
      fetch("/api/users/patients", { credentials: "include" }).then((res) => res.json()),
      fetch("/api/users/doctors", { credentials: "include" }).then((res) => res.json()),
    ]).then(([p, d]) => {
      setPatients(p);
      setDoctors(d);
      setLoading(false);
    });
  }

  useEffect(loadData, []);

  async function handleAssign(patientId: string, doctorId: string) {
    if (!doctorId) return;
    await fetch(`/api/users/patients/${patientId}/assign-doctor`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ doctorId }),
    });
    loadData();
  }

  if (loading) return <p>Loading...</p>;

  return (
    <section>
      <h2>All patients</h2>
      {patients.length === 0 ? (
        <p>No patients yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Assigned doctor</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p._id}>
                <td>{p.name}</td>
                <td>{p.email}</td>
                <td>
                  <select
                    value={p.assignedDoctor?._id ?? ""}
                    onChange={(e) => handleAssign(p._id, e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {doctors.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
