export type Job = {
  id: string;
  runAt: number;
  action: "publish";
  payload: any;
};

class SchedulerService {
  private jobs: Job[] = [];

  addJob(job: Job) {
    this.jobs.push(job);
    console.log("Job added:", job.id);
  }

  start() {
    setInterval(async () => {
      const now = Date.now();

      for (let i = 0; i < this.jobs.length; i++) {
        const job = this.jobs[i];

        if (job.runAt <= now) {
          console.log("Executing job:", job.id);

          if (job.action === "publish") {
            const res = await fetch(`${process.env.API_URL}/api/publish`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...job.payload.product,
              }),
            });
          }

          // remove job after execution
          this.jobs.splice(i, 1);
          i--;
        }
      }
    }, 1000);
  }
}

export const schedulerService = new SchedulerService();
