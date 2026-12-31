package com.nihal.codearena.execution;

import com.nihal.codearena.common.exception.TooManyRequestsException;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class JudgeCapacityTest {
    @Test
    void sampleRunsCannotOpenMoreSandboxesThanTheGlobalLimit() throws Exception {
        var started = new CountDownLatch(2);
        var release = new CountDownLatch(1);
        var opened = new AtomicInteger();
        var service = new JudgeService(source -> {
            opened.incrementAndGet();
            started.countDown();
            try {
                if (!release.await(5, TimeUnit.SECONDS)) throw new AssertionError("Test release timed out");
            } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
            return new EmptySession();
        }, 2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> service.judge("first", List.of(), true));
            var second = pool.submit(() -> service.judge("second", List.of(), true));
            try {
                assertTrue(started.await(3, TimeUnit.SECONDS));
                assertThrows(TooManyRequestsException.class, () -> service.judge("interactive", List.of(), false));
                assertEquals(2, opened.get());
            } finally { release.countDown(); }
            first.get(3, TimeUnit.SECONDS);
            second.get(3, TimeUnit.SECONDS);
        }
        assertDoesNotThrow(() -> service.judge("capacity released", List.of(), false));
    }

    @Test
    void failureToOpenASandboxDoesNotLeakItsExecutionSlot() {
        var opened = new AtomicInteger();
        var service = new JudgeService(source -> {
            if (opened.incrementAndGet() == 1) throw new ExecutionFailedException("Docker unavailable", null);
            return new EmptySession();
        }, 1);
        assertThrows(ExecutionFailedException.class, () -> service.judge("first", List.of(), false));
        assertDoesNotThrow(() -> service.judge("retry", List.of(), false));
    }

    @Test
    void interruptedQueuedJobsPreserveInterruptionAndDoNotLeakCapacity() {
        var service = new JudgeService(source -> new EmptySession(), 1);
        Thread.currentThread().interrupt();
        try {
            assertThrows(ExecutionFailedException.class, () -> service.judge("queued", List.of(), true));
            assertTrue(Thread.currentThread().isInterrupted());
        } finally { Thread.interrupted(); }
        assertDoesNotThrow(() -> service.judge("interactive", List.of(), false));
    }

    private static class EmptySession implements ExecutionSession {
        public boolean isCompiled() { return true; }
        public String compilerOutput() { return ""; }
        public RunResult run(String input) { throw new AssertionError("No cases are supplied by this test"); }
        public void close() { }
    }
}
