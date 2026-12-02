export type Semester = {
  tahunAkademik: string;
  semester: string;
  label: string;
  aktif: boolean;
};

export type Jadwal = {
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  ruang: string;
};

export type DosenRef = {
  nama: string;
  nidn: string;
  email: string;
  jabatan: string;
};

export type Student = {
  id: string;
  nim: string;
  nama: string;
  email: string;
  telepon: string;
  alamat: string;
  tempatLahir: string;
  tanggalLahir: string;
  angkatan: number;
  semester: number;
  status: string;
  prodi: {
    kode: string;
    nama: string;
    jenjang: string;
    gelar: string;
    fakultas: { kode: string; nama: string };
  };
  dosenWali: DosenRef | null;
};

export type MeResponse = {
  student: Student;
  periode: Semester;
  semesters: Semester[];
};

export type Dosen = {
  id: string;
  nidn: string;
  nama: string;
  email: string;
  jabatan: string;
  prodi: {
    kode: string;
    nama: string;
    jenjang: string;
    gelar: string;
    fakultas: { kode: string; nama: string };
  };
};

export type LoginResponse =
  | { role: "mahasiswa"; student: Student }
  | { role: "dosen"; dosen: Dosen };

export type DosenMeResponse = {
  dosen: Dosen;
  periode: Semester;
};

export type Bimbingan = {
  mahasiswaId: string;
  nim: string;
  nama: string;
  email: string;
  status: string;
  angkatan: number;
  semester: number;
  krs: KrsResponse;
};

export type BimbinganResponse = {
  periode: Semester;
  bimbingan: Bimbingan[];
};

export type DosenStudentGrade = {
  krsId: string;
  mahasiswaId: string;
  nim: string;
  nama: string;
  status: string;
  nilaiAngka: number | null;
  nilaiHuruf: string;
  bobot: number;
};

export type DosenKelas = {
  id: string;
  kode: string;
  mataKuliah: string;
  kodeMk: string;
  sks: number;
  semester: number;
  jadwal: Jadwal | null;
  kapasitas: number;
  terisi: number;
  mahasiswa?: DosenStudentGrade[];
};

export type DosenKelasResponse = {
  periode: Semester;
  kelas: DosenKelas[];
};

export type DosenDashboardResponse = {
  dosen: Dosen;
  periode: Semester;
  bimbingan: number;
  menunggu: number;
  kelas: number;
  jadwalHariIni: DosenKelas[];
  jadwalBerikutnya: DosenKelas[];
  pengumuman: string[];
};

export type KrsEntry = {
  id: string;
  kelasId: string;
  kode: string;
  mataKuliah: string;
  sks: number;
  dosen: string;
  jadwal: Jadwal | null;
  status: string;
  nilaiHuruf: string;
};

export type Kelas = {
  id: string;
  kode: string;
  mataKuliah: string;
  kodeMk: string;
  sks: number;
  semester: number;
  dosen: string;
  jadwal: Jadwal | null;
  kapasitas: number;
  terisi: number;
  selected: boolean;
};

export type KrsResponse = {
  periode: Semester;
  status: string;
  catatan: string;
  sks: number;
  maxSks: number;
  entries: KrsEntry[];
  classes: Kelas[];
};

export type DashboardResponse = {
  student: Student;
  periode: Semester;
  ipk: number;
  sks: number;
  sksLulus: number;
  sksAktif: number;
  statusKrs: string;
  jadwalHariIni: KrsEntry[];
  jadwalBerikutnya: KrsEntry[];
  pengumuman: string[];
};

export type NilaiEntry = {
  kode: string;
  mataKuliah: string;
  sks: number;
  nilaiAngka: number | null;
  nilaiHuruf: string;
  bobot: number;
};

export type KhsPeriod = {
  tahunAkademik: string;
  semester: string;
  label: string;
  ips: number;
  sks: number;
  mutu: number;
  entries: NilaiEntry[];
};

export type KhsResponse = {
  periods: KhsPeriod[];
  ipk: number;
  totalSks: number;
  sksLulus: number;
};

export type JadwalDay = {
  hari: string;
  items: KrsEntry[];
};

export type JadwalResponse = {
  periode: Semester;
  days: JadwalDay[];
};
